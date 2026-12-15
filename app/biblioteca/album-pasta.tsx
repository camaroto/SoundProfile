"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BotaoFavorito } from "@/app/components/avaliacoes";
import BotaoCompartilhar from "@/app/components/social/botao-compartilhar";
import { IconeLista, IconeLixeira } from "@/app/components/botoes-acao";
import SeletorStatusBiblioteca from "./seletor-status";
import { listarMusicasBibliotecaAction, removerAlbumBibliotecaAction, salvarMusicaBibliotecaAction, type MusicaDaBiblioteca } from "./actions";

type StatusAlbum = "QUERO_OUVIR" | "OUVINDO" | "JA_OUVI";
type Props = {
  album: {
    idAlbum: number; slug: string; titulo: string; artista: string; capa: string | null;
    ano: number | null; status: StatusAlbum; favorito: boolean;
  };
};

export default function AlbumPastaBiblioteca({ album }: Props) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [faixas, setFaixas] = useState<MusicaDaBiblioteca[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState<number | null>(null);
  const [erro, setErro] = useState("");
  const [confirmandoRemocao, setConfirmandoRemocao] = useState(false);
  const [removendo, iniciarRemocao] = useTransition();
  const [erroRemocao, setErroRemocao] = useState("");

  function removerDaBiblioteca() {
    setErroRemocao("");
    iniciarRemocao(async () => {
      try {
        const dados = new FormData();
        dados.set("idAlbum", String(album.idAlbum));
        await removerAlbumBibliotecaAction(dados);
        router.refresh();
      } catch {
        setErroRemocao("Não foi possível remover o álbum. Tente novamente.");
        setConfirmandoRemocao(false);
      }
    });
  }

  useEffect(() => {
    if (!aberto) return;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const fecharEsc = (e: KeyboardEvent) => { if (e.key === "Escape") setAberto(false); };
    document.addEventListener("keydown", fecharEsc);
    return () => {
      document.body.style.overflow = overflowAnterior;
      document.removeEventListener("keydown", fecharEsc);
    };
  }, [aberto]);

  async function abrir() {
    setAberto(true);
    if (faixas.length || carregando) return;
    setCarregando(true);
    setErro("");
    try {
      setFaixas(await listarMusicasBibliotecaAction(album.idAlbum));
    } catch {
      setErro("Não foi possível carregar as músicas deste álbum.");
    } finally {
      setCarregando(false);
    }
  }

  async function alterar(faixa: MusicaDaBiblioteca, marcado: boolean) {
    setSalvando(faixa.idMusica);
    setErro("");
    try {
      const status = marcado ? "JA_OUVI" : "QUERO_OUVIR";
      await salvarMusicaBibliotecaAction(faixa.idMusica, status);
      setFaixas((atuais) => atuais.map((item) => item.idMusica === faixa.idMusica ? { ...item, status } : item));
      router.refresh();
    } catch {
      setErro("Não foi possível salvar o progresso desta música.");
    } finally {
      setSalvando(null);
    }
  }

  async function marcarTodas(marcado: boolean) {
    const pendentes = faixas.filter((f) => (f.status === "JA_OUVI") !== marcado);
    if (!pendentes.length) return;
    setSalvando(-1);
    setErro("");
    try {
      await Promise.all(pendentes.map((faixa) =>
        salvarMusicaBibliotecaAction(faixa.idMusica, marcado ? "JA_OUVI" : "QUERO_OUVIR")
      ));
      setFaixas((atuais) => atuais.map((faixa) => ({ ...faixa, status: marcado ? "JA_OUVI" : "QUERO_OUVIR" })));
      router.refresh();
    } catch {
      setErro("Não foi possível atualizar todas as faixas. Tente novamente.");
      try { setFaixas(await listarMusicasBibliotecaAction(album.idAlbum)); } catch { /* preserva a lista atual */ }
    } finally {
      setSalvando(null);
    }
  }

  const concluidas = faixas.filter((f) => f.status === "JA_OUVI").length;
  const todasConcluidas = faixas.length > 0 && concluidas === faixas.length;
  const progresso = faixas.length ? Math.round((concluidas / faixas.length) * 100) : 0;

  return (
    <li className="group flex h-full min-w-0 flex-col rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3 transition hover:border-violet-400/30 hover:bg-white/[0.045]">
      <div className="relative">
        <Link href={`/album/${album.slug}`} aria-label={`Abrir ${album.titulo}`} className="block aspect-square overflow-hidden rounded-xl bg-gradient-to-br from-violet-950 to-neutral-900">
          {album.capa ? <img src={album.capa} alt={`Capa de ${album.titulo}`} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center text-4xl text-violet-300/60">♫</div>}
        </Link>
        <div className="absolute right-2 top-2 flex items-center gap-1.5">
          <BotaoCompartilhar tipo="album" idItem={album.idAlbum} titulo={album.titulo} artista={album.artista} tamanho="sm" variante="capa" />
          <BotaoFavorito tipo="album" idItem={album.idAlbum} favorito={album.favorito} tamanho="sm" variante="capa" />
        </div>
      </div>

      <Link href={`/album/${album.slug}`} className="mt-3 block">
        <p className="line-clamp-2 min-h-10 text-sm font-semibold leading-5 group-hover:text-violet-300">{album.titulo}</p>
        <p className="mt-1 min-h-4 truncate text-xs text-white/45">{album.artista}{album.ano ? ` · ${album.ano}` : ""}</p>
      </Link>

      <div className="mt-3">
        <SeletorStatusBiblioteca key={`${album.idAlbum}-${album.status}`} idAlbum={album.idAlbum} statusInicial={album.status} titulo={album.titulo} tamanho="sm" />
      </div>

      {confirmandoRemocao ? (
        <div role="alertdialog" aria-label={`Remover ${album.titulo} da biblioteca`} className="mt-2 rounded-xl border border-red-400/25 bg-red-500/[0.07] p-3">
          <p className="text-xs leading-5 text-red-100/90">Remover este álbum da biblioteca? Seu progresso nas músicas e o favorito também serão apagados.</p>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => setConfirmandoRemocao(false)} disabled={removendo} className="h-8 flex-1 rounded-full border border-white/10 text-xs text-white/70 transition hover:bg-white/10 disabled:opacity-40">Cancelar</button>
            <button type="button" onClick={removerDaBiblioteca} disabled={removendo} className="h-8 flex-1 rounded-full bg-red-500/80 text-xs font-semibold text-white transition hover:bg-red-500 disabled:opacity-60">{removendo ? "Removendo..." : "Remover"}</button>
          </div>
        </div>
      ) : (
        <div className="mt-2 flex items-center gap-2">
          <button type="button" onClick={() => void abrir()} aria-haspopup="dialog" aria-label={`Gerenciar músicas de ${album.titulo}`} title="Gerenciar músicas" className="inline-flex h-9 min-w-0 flex-1 items-center justify-center gap-2 rounded-full border border-violet-400/25 bg-violet-500/10 px-3 text-xs font-semibold text-violet-100 transition hover:border-violet-300/50 hover:bg-violet-500/20 active:scale-[.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">
            <IconeLista />
            <span className="truncate">Músicas</span>
          </button>
          <button type="button" onClick={() => setConfirmandoRemocao(true)} aria-label={`Remover ${album.titulo} da biblioteca`} title="Remover da biblioteca" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 text-white/45 transition hover:border-red-400/40 hover:bg-red-500/10 hover:text-red-300 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400">
            <IconeLixeira />
          </button>
        </div>
      )}
      {erroRemocao && <p role="alert" className="mt-1 text-xs text-red-300">{erroRemocao}</p>}

      {aberto && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 p-3 backdrop-blur-md sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget) setAberto(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby={`faixas-${album.idAlbum}`} className="flex max-h-[min(88dvh,760px)] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#12101a] shadow-[0_24px_100px_rgba(0,0,0,.65)]">
            <header className="flex items-center gap-4 border-b border-white/10 p-4 sm:p-6">
              {album.capa ? <img src={album.capa} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover shadow-lg" /> : <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-2xl">♫</div>}
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-violet-300">Progresso do álbum</p>
                <h2 id={`faixas-${album.idAlbum}`} className="mt-1 truncate text-lg font-semibold text-white sm:text-xl">{album.titulo}</h2>
                <p className="truncate text-sm text-white/45">{album.artista}</p>
              </div>
              <button type="button" onClick={() => setAberto(false)} aria-label="Fechar" className="rounded-full border border-white/10 p-2.5 text-white/55 transition hover:bg-white/10 hover:text-white">✕</button>
            </header>

            <div className="border-b border-white/10 bg-white/[.02] px-4 py-4 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><p className="text-sm font-semibold text-white">{concluidas} de {faixas.length} músicas ouvidas</p><p className="mt-0.5 text-xs text-white/40">{todasConcluidas ? "Álbum concluído — você já ouviu tudo!" : "Marque cada faixa conforme for ouvindo."}</p></div>
                <button type="button" onClick={() => void marcarTodas(!todasConcluidas)} disabled={!faixas.length || salvando !== null || carregando} className="rounded-xl border border-violet-400/25 bg-violet-500/10 px-3 py-2 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/20 disabled:opacity-40">{todasConcluidas ? "Desmarcar todas" : "Marcar todas"}</button>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-400 transition-all duration-300" style={{ width: `${progresso}%` }} /></div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
              {carregando && <p className="py-12 text-center text-sm text-white/45">Carregando faixas...</p>}
              {erro && <p role="alert" className="mb-3 rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-200">{erro}</p>}
              {!carregando && !faixas.length && <p className="py-12 text-center text-sm text-white/45">Nenhuma música cadastrada para este álbum.</p>}
              <ul className="space-y-1">
                {faixas.map((faixa) => {
                  const marcado = faixa.status === "JA_OUVI";
                  return (
                    <li key={faixa.idMusica}>
                      <label className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-3 py-3 transition sm:px-4 ${marcado ? "border-emerald-400/15 bg-emerald-400/[.045]" : "border-transparent hover:border-white/10 hover:bg-white/[.035]"} ${salvando === faixa.idMusica || salvando === -1 ? "opacity-60" : ""}`}>
                        <input type="checkbox" checked={marcado} disabled={salvando !== null} onChange={(e) => void alterar(faixa, e.target.checked)} className="h-5 w-5 shrink-0 appearance-none rounded-md border border-violet-300/40 bg-[#171322] transition checked:border-violet-300 checked:bg-violet-500 checked:shadow-[inset_0_0_0_2px_rgba(23,19,34,.9)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 disabled:cursor-not-allowed" />
                        <span className="w-7 shrink-0 text-right text-xs tabular-nums text-white/30">{faixa.faixa ?? "–"}</span>
                        <span className="min-w-0 flex-1"><span className={`block truncate text-sm font-medium ${marcado ? "text-white/55 line-through" : "text-white"}`}>{faixa.titulo}</span><span className="mt-0.5 block text-[11px] text-white/35">{marcado ? "Já ouvi" : "Ainda não ouvi"}</span></span>
                        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm ${marcado ? "bg-emerald-400/15 text-emerald-300" : "bg-white/[.04] text-white/25"}`}>{marcado ? "✓" : "♫"}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
            <footer className="flex items-center justify-between gap-3 border-t border-white/10 bg-black/10 px-4 py-3 sm:px-6">
              <p className="text-xs text-white/35">O status do álbum é atualizado automaticamente.</p>
              <button type="button" onClick={() => setAberto(false)} className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500">Concluir</button>
            </footer>
          </section>
        </div>
      )}
    </li>
  );
}
