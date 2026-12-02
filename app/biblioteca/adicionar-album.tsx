"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  importarAlbumSpotifyAction,
  listarMusicasBibliotecaAction,
  salvarAlbumBibliotecaAction,
  salvarMusicaBibliotecaAction,
  removerMusicaBibliotecaAction,
  type MusicaDaBiblioteca,
} from "./actions";

type Status = "QUERO_OUVIR" | "OUVINDO" | "JA_OUVI";
type StatusFaixa = "QUERO_OUVIR" | "JA_OUVI";
type AlbumResultado = {
  idAlbum: number | null;
  slug: string | null;
  spotifyId: string | null;
  titulo: string;
  artista: string;
  capa: string | null;
  ano: number | null;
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
  const [albumFaixas, setAlbumFaixas] = useState<AlbumResultado | null>(null);
  const [faixas, setFaixas] = useState<MusicaDaBiblioteca[]>([]);
  const [carregandoFaixas, setCarregandoFaixas] = useState(false);
  const [salvandoFaixa, setSalvandoFaixa] = useState<number | null>(null);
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
      if ((dados.itens ?? []).length === 0) setErro("Nenhum álbum encontrado. Tente pesquisar pelo nome do artista.");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao pesquisar álbuns.");
    } finally {
      setPesquisando(false);
    }
  }

  async function garantirAlbum(album: AlbumResultado) {
    if (album.idAlbum) return album.idAlbum;
    if (!album.spotifyId) throw new Error("Não foi possível identificar este álbum.");
    const importado = await importarAlbumSpotifyAction(album.spotifyId);
    return importado.idAlbum;
  }

  function adicionar(album: AlbumResultado) {
    setErro("");
    iniciarTransicao(async () => {
      try {
        const idAlbum = await garantirAlbum(album);
        const dados = new FormData();
        dados.set("idAlbum", String(idAlbum));
        dados.set("status", status);
        await salvarAlbumBibliotecaAction(dados);
        setAberto(false);
        setBusca("");
        setResultados([]);
        setAlbumFaixas(null);
        router.refresh();
      } catch (e) {
        setErro(e instanceof Error ? e.message : "Não foi possível adicionar o álbum. Tente novamente.");
      }
    });
  }

  async function abrirFaixas(album: AlbumResultado) {
    setErro("");
    setCarregandoFaixas(true);
    try {
      const idAlbum = await garantirAlbum(album);
      const dados = new FormData();
      dados.set("idAlbum", String(idAlbum));
      dados.set("status", status);
      await salvarAlbumBibliotecaAction(dados);
      const lista = await listarMusicasBibliotecaAction(idAlbum);
      setAlbumFaixas(album);
      setFaixas(lista);
      router.refresh();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar as faixas.");
    } finally {
      setCarregandoFaixas(false);
    }
  }

  async function alterarFaixa(faixa: MusicaDaBiblioteca, novoStatus: string) {
    if (novoStatus !== "" && novoStatus !== "QUERO_OUVIR" && novoStatus !== "JA_OUVI") return;
    setSalvandoFaixa(faixa.idMusica);
    setErro("");
    try {
      if (novoStatus === "") await removerMusicaBibliotecaAction(faixa.idMusica);
      else await salvarMusicaBibliotecaAction(faixa.idMusica, novoStatus as StatusFaixa);
      setFaixas((atuais) => atuais.map((item) => item.idMusica === faixa.idMusica ? { ...item, status: novoStatus === "" ? null : novoStatus as StatusFaixa } : item));
      router.refresh();
    } catch {
      setErro("Não foi possível salvar o progresso desta música.");
    } finally {
      setSalvandoFaixa(null);
    }
  }

  return (
    <>
      <li className="min-w-0">
        <button
          type="button"
          onClick={() => { setStatus(statusInicial); setAberto(true); setErro(""); setAlbumFaixas(null); }}
          className="flex aspect-[3/4.2] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-violet-400/35 bg-violet-500/[0.035] p-4 text-center transition hover:border-violet-300/70 hover:bg-violet-500/[0.09] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
          aria-label="Adicionar álbum à biblioteca"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-violet-400/30 bg-violet-500/10 text-4xl font-light text-violet-200">+</span>
          <span className="mt-4 text-sm font-semibold text-white/75">Adicionar álbum</span>
          <span className="mt-1 text-xs text-white/35">Pesquisar no catálogo e Spotify</span>
        </button>
      </li>
      {aberto && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) setAberto(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="titulo-adicionar-album" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#15121d] p-5 shadow-2xl shadow-black/60 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="titulo-adicionar-album" className="text-xl font-semibold">{albumFaixas ? "Escolher músicas" : "Adicionar à biblioteca"}</h2>
                <p className="mt-1 text-sm text-white/45">{albumFaixas ? `${albumFaixas.titulo} · ${albumFaixas.artista}` : "Pesquise pelo nome do álbum ou do artista. Os resultados também vêm do Spotify."}</p>
              </div>
              <button type="button" onClick={() => { setAberto(false); setAlbumFaixas(null); }} aria-label="Fechar" className="rounded-lg px-3 py-1 text-xl text-white/50 hover:bg-white/10 hover:text-white">×</button>
            </div>

            {!albumFaixas ? (
              <>
                <label htmlFor="status-novo-album" className="mt-5 block text-sm font-medium text-white/70">Status do álbum</label>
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
                  <ul className="mt-4 max-h-[48vh] space-y-2 overflow-y-auto">
                    {resultados.map((album, indice) => (
                      <li key={album.idAlbum ?? album.spotifyId ?? indice} className="flex flex-wrap items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-2.5">
                        {album.capa ? <img src={album.capa} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" /> : <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-violet-950 text-2xl">♫</div>}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-white">{album.titulo}</p>
                          <p className="truncate text-xs text-white/45">{album.artista}{album.ano ? " · " + album.ano : ""}</p>
                        </div>
                        <div className="flex shrink-0 gap-2">
                          <button type="button" disabled={salvando || carregandoFaixas} onClick={() => adicionar(album)} className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50">{salvando ? "..." : "Adicionar álbum"}</button>
                          <button type="button" disabled={salvando || carregandoFaixas} onClick={() => abrirFaixas(album)} className="rounded-lg border border-violet-400/30 px-3 py-2 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/10 disabled:opacity-50">{carregandoFaixas ? "Carregando..." : "Escolher músicas"}</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <p className="text-sm text-white/65">O álbum foi adicionado como uma pasta na sua biblioteca.</p>
                  <button type="button" onClick={() => setAlbumFaixas(null)} className="text-xs font-semibold text-violet-300 hover:text-violet-200">Voltar à busca</button>
                </div>
                {erro && <p role="status" className="mt-3 text-sm text-amber-300">{erro}</p>}
                <ul className="mt-4 max-h-[55vh] divide-y divide-white/[0.07] overflow-y-auto">
                  {faixas.map((faixa) => (
                    <li key={faixa.idMusica} className="flex items-center gap-3 py-3">
                      <span className="w-6 shrink-0 text-right text-xs tabular-nums text-white/35">{faixa.faixa ?? "–"}</span>
                      <span className="min-w-0 flex-1 truncate text-sm text-white/85">{faixa.titulo}</span>
                      {faixa.status === "JA_OUVI" && <span className="text-emerald-300" aria-label="Já ouvi">✓</span>}
                      <select
                        aria-label={`Situação de ${faixa.titulo}`}
                        value={faixa.status ?? ""}
                        disabled={salvandoFaixa === faixa.idMusica}
                        onChange={(e) => alterarFaixa(faixa, e.target.value)}
                        className="max-w-[145px] rounded-lg border border-white/10 bg-neutral-900 px-2 py-2 text-xs text-white outline-none focus:border-violet-500 disabled:opacity-50"
                      >
                        <option value="">Não adicionar</option>
                        <option value="QUERO_OUVIR">Quero ouvir</option>
                        <option value="JA_OUVI">Já ouvi</option>
                      </select>
                    </li>
                  ))}
                </ul>
                {faixas.length === 0 && <p className="py-8 text-center text-sm text-white/45">Nenhuma faixa encontrada para este álbum.</p>}
                <p className="mt-3 text-xs text-white/35">As alterações são salvas automaticamente. Ao marcar uma faixa como já ouvida, o álbum passa de Quero ouvir para Ouvindo.</p>
                <button type="button" onClick={() => { setAberto(false); setAlbumFaixas(null); router.refresh(); }} className="mt-4 w-full rounded-lg bg-violet-600 px-4 py-3 text-sm font-semibold text-white hover:bg-violet-500">Concluir</button>
              </>
            )}
            {!albumFaixas && <p className="mt-4 text-xs text-white/30">O álbum será adicionado em: {NOMES[status]}.</p>}
          </section>
        </div>
      )}
    </>
  );
}
