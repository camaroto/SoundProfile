"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { salvarAlbumBibliotecaAction } from "./actions";

type Status = "QUERO_OUVIR" | "OUVINDO" | "JA_OUVI";
type AlbumResultado = {
  idAlbum: number; slug: string; titulo: string; artista: string; capa: string | null; ano: number | null;
};

const NOMES: Record<Status, string> = {
  QUERO_OUVIR: "Quero ouvir",
  OUVINDO: "Ouvindo",
  JA_OUVI: "Já ouvi",
};

export default function AdicionarAlbumBiblioteca({ statusInicial = "QUERO_OUVIR" }: { statusInicial?: Status }) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState<Status>(statusInicial);
  const [resultados, setResultados] = useState<AlbumResultado[]>([]);
  const [pesquisando, setPesquisando] = useState(false);
  const [erro, setErro] = useState("");
  const [salvando, iniciarTransicao] = useTransition();

  async function pesquisar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (busca.trim().length < 2) {
      setErro("Digite pelo menos 2 caracteres.");
      return;
    }
    setPesquisando(true);
    setErro("");
    try {
      const resposta = await fetch("/api/biblioteca/buscar-albuns?q=" + encodeURIComponent(busca.trim()));
      const dados = await resposta.json();
      if (!resposta.ok) throw new Error(dados.erro || "Não foi possível pesquisar.");
      setResultados(dados.itens ?? []);
      if ((dados.itens ?? []).length === 0) setErro("Nenhum álbum encontrado.");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao pesquisar álbuns.");
    } finally {
      setPesquisando(false);
    }
  }

  function adicionar(idAlbum: number) {
    const dados = new FormData();
    dados.set("idAlbum", String(idAlbum));
    dados.set("status", status);
    setErro("");
    iniciarTransicao(async () => {
      try {
        await salvarAlbumBibliotecaAction(dados);
        setAberto(false);
        setBusca("");
        setResultados([]);
        router.refresh();
      } catch {
        setErro("Não foi possível adicionar o álbum. Tente novamente.");
      }
    });
  }

  return (
    <>
      <li className="min-w-0">
        <button
          type="button"
          onClick={() => { setStatus(statusInicial); setAberto(true); setErro(""); }}
          className="flex aspect-[3/4.2] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-violet-400/35 bg-violet-500/[0.035] p-4 text-center transition hover:border-violet-300/70 hover:bg-violet-500/[0.09] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
          aria-label="Adicionar álbum à biblioteca"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-violet-400/30 bg-violet-500/10 text-4xl font-light text-violet-200">+</span>
          <span className="mt-4 text-sm font-semibold text-white/75">Adicionar álbum</span>
          <span className="mt-1 text-xs text-white/35">Pesquisar no catálogo</span>
        </button>
      {aberto && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) setAberto(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="titulo-adicionar-album" className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/10 bg-[#15121d] p-5 shadow-2xl shadow-black/60 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="titulo-adicionar-album" className="text-xl font-semibold">Adicionar à biblioteca</h2>
                <p className="mt-1 text-sm text-white/45">Encontre um álbum e escolha em qual lista ele deve entrar.</p>
              </div>
              <button type="button" onClick={() => setAberto(false)} aria-label="Fechar" className="rounded-lg px-3 py-1 text-xl text-white/50 hover:bg-white/10 hover:text-white">×</button>
            </div>

            <label htmlFor="status-novo-album" className="mt-5 block text-sm font-medium text-white/70">Adicionar em</label>
            <select id="status-novo-album" value={status} onChange={(e) => setStatus(e.target.value as Status)} className="mt-2 w-full rounded-lg border border-white/10 bg-neutral-900 px-3 py-3 text-sm text-white outline-none focus:border-violet-500">
              <option value="QUERO_OUVIR">Quero ouvir</option>
              <option value="OUVINDO">Ouvindo</option>
              <option value="JA_OUVI">Já ouvi</option>
            </select>

            <form onSubmit={pesquisar} className="mt-4 flex gap-2">
              <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Nome do álbum ou artista..." className="min-w-0 flex-1 rounded-lg border border-white/10 bg-neutral-900 px-3 py-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-violet-500" />
              <button type="submit" disabled={pesquisando} className="rounded-lg bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50">{pesquisando ? "Buscando..." : "Buscar"}</button>
            </form>

            {erro && <p role="status" className="mt-3 text-sm text-amber-300">{erro}</p>}

            {resultados.length > 0 && (
              <ul className="mt-4 max-h-[42vh] space-y-2 overflow-y-auto">
                {resultados.map((album) => (
                  <li key={album.idAlbum} className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-2.5">
                    {album.capa ? <img src={album.capa} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" /> : <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-violet-950 text-2xl">♫</div>}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">{album.titulo}</p>
                      <p className="truncate text-xs text-white/45">{album.artista}{album.ano ? " · " + album.ano : ""}</p>
                    </div>
                    <button type="button" disabled={salvando} onClick={() => adicionar(album.idAlbum)} className="shrink-0 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50">{salvando ? "..." : "Adicionar"}</button>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-xs text-white/30">A lista selecionada é: {NOMES[status]}.</p>
          </section>
        </div>
      )}
      </li>
    </>
  );
}
