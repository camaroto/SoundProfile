"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

/** De quanto em quanto tempo o player do Spotify é consultado. A API só conta intervalos de até 90 s. */
const INTERVALO_MS = 30_000;
/** Não repete a sincronização do histórico a cada página aberta: no máximo uma vez a cada 10 minutos. */
const PAUSA_SINCRONIZACAO_MS = 10 * 60_000;
/** Mínimo entre dois recarregamentos automáticos da tela de estatísticas. */
const PAUSA_ATUALIZACAO_MS = 20_000;

const CHAVE_SINCRONIZACAO = "sp:sincronizacao";
const CHAVE_AVISO = "sp:aviso-dispensado";

type Resposta = { ok: boolean; status: number; dados: Record<string, unknown> | null };

async function chamar(caminho: string): Promise<Resposta> {
  try {
    const resposta = await fetch(caminho, { cache: "no-store" });
    const dados = await resposta.json().catch(() => null);
    return { ok: resposta.ok, status: resposta.status, dados };
  } catch {
    return { ok: false, status: 0, dados: null };
  }
}

/** Telas que mostram minutos e reproduções: elas se atualizam sozinhas quando algo novo é registrado. */
function mostraEstatisticas(caminho: string, username: string) {
  const proprioPerfil = `/perfil/${username}`;
  return (
    caminho === proprioPerfil ||
    caminho.startsWith(`${proprioPerfil}/`) ||
    caminho.startsWith("/perfil/estatisticas-musicais") ||
    caminho.startsWith("/perfil/arquivo-musical")
  );
}

const exigeAcaoDoUsuario = (codigo: unknown) => codigo === "SPOTIFY_RECONECTAR" || codigo === "SPOTIFY_SEM_PERMISSAO";

type Aviso = { mensagem: string; reconectar: boolean };

/**
 * Acompanha o que a pessoa ouve no Spotify enquanto ela navega por qualquer página do site (não só no
 * próprio perfil), importa o histórico recente e atualiza as estatísticas na tela. Fica montado no layout.
 */
export default function SincronizadorMusical({ username }: { username: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const caminhoAtual = useRef(pathname);
  const [aviso, setAviso] = useState<Aviso | null>(null);

  useEffect(() => {
    caminhoAtual.current = pathname;
  }, [pathname]);

  useEffect(() => {
    let ativo = true;
    let temporizador: number | undefined;
    let ultimaAtualizacao = 0;
    let ultimaObservacao = 0;

    // Ao voltar para a aba, consulta na hora: navegadores atrasam os timers de abas em segundo plano.
    const aoVoltarParaAba = () => {
      if (document.visibilityState === "visible" && Date.now() - ultimaObservacao > 10_000) void observar();
    };

    const parar = () => {
      if (temporizador !== undefined) window.clearInterval(temporizador);
      temporizador = undefined;
      document.removeEventListener("visibilitychange", aoVoltarParaAba);
    };

    const atualizarTela = () => {
      if (!mostraEstatisticas(caminhoAtual.current, username)) return;
      if (Date.now() - ultimaAtualizacao < PAUSA_ATUALIZACAO_MS) return;
      ultimaAtualizacao = Date.now();
      router.refresh();
    };

    /** Devolve true se a consulta deve parar (precisa de ação da pessoa ou não há mais sessão). */
    const tratarFalha = (resposta: Resposta): boolean => {
      if (resposta.ok) return false;
      if (resposta.status === 401) return true;
      const codigo = resposta.dados?.codigo;
      if (codigo === "SPOTIFY_NAO_CONECTADO") return true;
      if (exigeAcaoDoUsuario(codigo)) {
        if (sessionStorage.getItem(CHAVE_AVISO) !== String(codigo)) {
          setAviso({
            mensagem: String(resposta.dados?.mensagem ?? "Reconecte sua conta do Spotify."),
            reconectar: true,
          });
        }
        return true;
      }
      return false; // falha passageira (limite, instabilidade): tenta de novo no próximo ciclo
    };

    async function observar() {
      if (!ativo) return;
      ultimaObservacao = Date.now();
      const resposta = await chamar("/api/spotify/conectar/observar");
      if (!ativo) return;
      if (tratarFalha(resposta)) return parar();
      if (resposta.dados?.registrada === true) atualizarTela();
    }

    async function sincronizarOutrasPlataformas(plataforma: "deezer" | "soundcloud") {
      const status = await chamar(`/api/${plataforma}/conectar/status`);
      if (!status.ok || !status.dados?.conectado || !ativo) return;
      await chamar(`/api/${plataforma}/conectar/sincronizar`);
    }

    async function iniciar() {
      const status = await chamar("/api/spotify/conectar/status");
      if (!ativo) return;

      const ultima = Number(sessionStorage.getItem(CHAVE_SINCRONIZACAO) ?? 0);
      const deveSincronizar = Date.now() - ultima > PAUSA_SINCRONIZACAO_MS;
      if (deveSincronizar) {
        sessionStorage.setItem(CHAVE_SINCRONIZACAO, String(Date.now()));
        void sincronizarOutrasPlataformas("deezer");
        void sincronizarOutrasPlataformas("soundcloud");
      }

      if (!status.ok || !status.dados?.conectado) return;
      if (status.dados.precisaReconectar === true) {
        const codigo = status.dados.statusSincronizacao === "sem_permissao" ? "SPOTIFY_SEM_PERMISSAO" : "SPOTIFY_RECONECTAR";
        if (sessionStorage.getItem(CHAVE_AVISO) !== codigo) {
          setAviso({
            mensagem: String(status.dados.erroSincronizacao ?? "Reconecte sua conta do Spotify para continuar acompanhando o que você ouve."),
            reconectar: true,
          });
        }
        return;
      }

      if (deveSincronizar) {
        const sincronizacao = await chamar("/api/spotify/conectar/sincronizar");
        if (!ativo) return;
        if (tratarFalha(sincronizacao)) return;
        if (Number(sincronizacao.dados?.novas ?? 0) > 0) atualizarTela();
      }

      void observar();
      temporizador = window.setInterval(() => void observar(), INTERVALO_MS);
      document.addEventListener("visibilitychange", aoVoltarParaAba);
    }

    void iniciar();
    return () => {
      ativo = false;
      parar();
    };
  }, [router, username]);

  if (!aviso) return null;
  return (
    <div role="status" className="fixed bottom-4 left-4 z-50 max-w-sm rounded-xl border border-amber-300/25 bg-[#14110a]/95 p-4 text-sm text-amber-100 shadow-lg backdrop-blur">
      <p className="font-medium">Spotify</p>
      <p className="mt-1 text-amber-100/80">{aviso.mensagem}</p>
      <div className="mt-3 flex items-center gap-3">
        {aviso.reconectar && (
          <a href="/api/spotify/conectar" className="rounded-lg bg-[#1ed760] px-3 py-1.5 text-xs font-semibold text-black hover:bg-[#1fdf64]">
            Reconectar Spotify
          </a>
        )}
        <button
          type="button"
          onClick={() => {
            sessionStorage.setItem(CHAVE_AVISO, "dispensado");
            setAviso(null);
          }}
          className="text-xs text-white/50 hover:text-white/80"
        >
          Dispensar
        </button>
      </div>
    </div>
  );
}
