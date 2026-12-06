"use client";

import { useState } from "react";
import { buscarConteudosCompartilhamentoAction, enviarConteudoConversaAction, enviarMusicaSpotifyConversaAction } from "@/app/social/actions";
import type { MensagemDto } from "@/lib/mensagens-tipos";

type Item = { id: number; titulo: string; artista: string; capa: string | null; slug: string };
type SpotifyItem = { spotifyId: string; titulo: string; artista: string; album: string; capa: string | null };
type Resultados = { musicas: Item[]; albuns: Item[]; spotify: SpotifyItem[] };

export default function SeletorConteudoChat({ idConversa, onEnviado }: { idConversa: number; onEnviado: (mensagem: MensagemDto) => void }) {
  const [aberto, setAberto] = useState(false);
  const [termo, setTermo] = useState("");
  const [resultados, setResultados] = useState<Resultados>({ musicas: [], albuns: [], spotify: [] });
  const [buscando, setBuscando] = useState(false);
  const [enviando, setEnviando] = useState<string | null>(null);
  const [erro, setErro] = useState("");

  async function buscar() {
    if (!termo.trim()) return;
    setBuscando(true);
    setErro("");
    try {
      setResultados(await buscarConteudosCompartilhamentoAction(termo));
    } catch {
      setErro("Não foi possível buscar músicas e álbuns.");
    } finally {
      setBuscando(false);
    }
  }

  async function enviar(tipo: "musica" | "album", item: Item) {
    const chave = `${tipo}-${item.id}`;
    setEnviando(chave);
    setErro("");
    try {
      const r = await enviarConteudoConversaAction(idConversa, tipo, item.id);
      if (r.ok) {
        onEnviado(r.mensagem);
        setAberto(false);
        setTermo("");
        setResultados({ musicas: [], albuns: [], spotify: [] });
      } else setErro(r.erro);
    } catch {
      setErro("Não foi possível enviar. Tente novamente.");
    } finally {
      setEnviando(null);
    }
  }


  async function enviarSpotify(item: SpotifyItem) {
    const chave = `spotify-${item.spotifyId}`;
    setEnviando(chave);
    setErro("");
    try {
      const r = await enviarMusicaSpotifyConversaAction(idConversa, item.spotifyId, item.titulo, item.artista, item.capa);
      if (r.ok) {
        onEnviado(r.mensagem);
        setAberto(false);
        setTermo("");
        setResultados({ musicas: [], albuns: [], spotify: [] });
      } else setErro(r.erro);
    } catch {
      setErro("Não foi possível enviar. Tente novamente.");
    } finally {
      setEnviando(null);
    }
  }

  function lista(tipo: "musica" | "album", itens: Item[]) {
    if (!itens.length) return null;
    return (
      <section className="mt-4">
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/45">{tipo === "musica" ? "Músicas" : "Álbuns"}</h3>
        <div className="space-y-1">
          {itens.map((item) => (
            <div key={item.id} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/[0.05]">
              {item.capa ? <img src={item.capa} alt="" className="h-11 w-11 rounded-lg object-cover" /> : <div className="h-11 w-11 rounded-lg bg-violet-500/15" />}
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-white">{item.titulo}</p><p className="truncate text-xs text-white/45">{item.artista}</p></div>
              <button type="button" disabled={enviando !== null} onClick={() => void enviar(tipo, item)} className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-50">{enviando === `${tipo}-${item.id}` ? "Enviando..." : "Enviar"}</button>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <>
      <button type="button" onClick={() => setAberto(true)} aria-label="Adicionar música ou álbum" title="Adicionar música ou álbum" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[.04] text-white/75 transition hover:border-violet-400/40 hover:bg-violet-500/15 hover:text-violet-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">
        <span aria-hidden="true" className="text-2xl font-light leading-none">+</span>
      </button>
      {aberto && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) setAberto(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="titulo-seletor-musica" className="w-full max-w-xl rounded-3xl border border-white/10 bg-[#12101a] p-5 shadow-[0_24px_100px_rgba(0,0,0,.65)] sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div><h2 id="titulo-seletor-musica" className="text-lg font-semibold text-white">Adicionar à conversa</h2><p className="mt-1 text-sm text-white/45">Pesquise e envie uma música ou álbum para esta conversa.</p></div>
              <button type="button" onClick={() => setAberto(false)} aria-label="Fechar" className="rounded-lg px-2 py-1 text-white/50 hover:bg-white/10 hover:text-white">✕</button>
            </div>
            <form className="mt-5 flex gap-2" onSubmit={(e) => { e.preventDefault(); void buscar(); }}>
              <input value={termo} onChange={(e) => setTermo(e.target.value)} autoFocus placeholder="Buscar música, álbum ou artista..." className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/35 focus:border-violet-500" />
              <button type="submit" disabled={buscando || !termo.trim()} className="rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50">{buscando ? "..." : "Buscar"}</button>
            </form>
            <div className="mt-3 max-h-[55vh] overflow-y-auto">
              {lista("musica", resultados.musicas)}
              {lista("album", resultados.albuns)}
              {resultados.spotify.length > 0 && (
                <section className="mt-4">
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/45">Também no Spotify</h3>
                  <div className="space-y-1">
                    {resultados.spotify.map((item) => (
                      <div key={item.spotifyId} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/[0.05]">
                        {item.capa ? <img src={item.capa} alt="" className="h-11 w-11 rounded-lg object-cover" /> : <div className="h-11 w-11 rounded-lg bg-violet-500/15" />}
                        <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-white">{item.titulo}</p><p className="truncate text-xs text-white/45">{item.artista} · {item.album}</p></div>
                        <button type="button" disabled={enviando !== null} onClick={() => void enviarSpotify(item)} className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-50">{enviando === `spotify-${item.spotifyId}` ? "Enviando..." : "Enviar"}</button>
                      </div>
                    ))}
                  </div>
                </section>
              )}
              {!buscando && termo && !resultados.musicas.length && !resultados.albuns.length && !resultados.spotify.length && <p className="py-8 text-center text-sm text-white/40">Nenhum resultado. Faça uma busca.</p>}
            </div>
            {erro && <p role="alert" className="mt-3 text-sm text-red-300">{erro}</p>}
          </section>
        </div>
      )}
    </>
  );
}
