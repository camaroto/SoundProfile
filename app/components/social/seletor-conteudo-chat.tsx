"use client";

import { useState } from "react";
import { IconeCarregando, IconeMais } from "@/app/components/botoes-acao";
import {
  buscarConteudosCompartilhamentoAction, enviarConteudoConversaAction,
  enviarMusicaSpotifyConversaAction, listarMusicasRecentesChatAction,
} from "@/app/social/actions";
import type { MensagemDto } from "@/lib/mensagens-tipos";

type Item = { id: number; titulo: string; artista: string; capa: string | null; slug: string };
type SpotifyItem = { spotifyId: string; titulo: string; artista: string; album: string; capa: string | null };
type Resultados = { musicas: Item[]; albuns: Item[]; artistas: Item[]; spotify: SpotifyItem[] };
type Aba = "recentes" | "musicas" | "albuns" | "artistas";

export default function SeletorConteudoChat({ idConversa, onEnviado }: { idConversa: number; onEnviado: (mensagem: MensagemDto) => void }) {
  const [aberto, setAberto] = useState(false);
  const [aba, setAba] = useState<Aba>("recentes");
  const [termo, setTermo] = useState("");
  const [resultados, setResultados] = useState<Resultados>({ musicas: [], albuns: [], artistas: [], spotify: [] });
  const [recentes, setRecentes] = useState<SpotifyItem[]>([]);
  const [carregandoRecentes, setCarregandoRecentes] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [enviando, setEnviando] = useState<string | null>(null);
  const [erro, setErro] = useState("");

  async function abrir() {
    setAberto(true);
    setAba("recentes");
    setErro("");
    if (recentes.length || carregandoRecentes) return;
    setCarregandoRecentes(true);
    try {
      const itens = await listarMusicasRecentesChatAction();
      setRecentes(itens.map((m) => ({ ...m, album: m.album || "Música ouvida recentemente" })));
    } catch {
      setErro("Não foi possível carregar suas músicas recentes.");
    } finally {
      setCarregandoRecentes(false);
    }
  }

  async function buscar() {
    if (!termo.trim()) return;
    setBuscando(true);
    setErro("");
    try {
      setResultados(await buscarConteudosCompartilhamentoAction(termo));
      setAba("musicas");
    } catch {
      setErro("Não foi possível buscar músicas e álbuns.");
    } finally {
      setBuscando(false);
    }
  }

  function concluirEnvio(mensagem: MensagemDto) {
    onEnviado(mensagem);
    setAberto(false);
    setTermo("");
    setResultados({ musicas: [], albuns: [], artistas: [], spotify: [] });
  }

  async function enviar(tipo: "musica" | "album" | "artista", item: Item) {
    const chave = `${tipo}-${item.id}`;
    setEnviando(chave);
    setErro("");
    try {
      const r = await enviarConteudoConversaAction(idConversa, tipo, item.id);
      if (r.ok) concluirEnvio(r.mensagem);
      else setErro(r.erro);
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
      if (r.ok) concluirEnvio(r.mensagem);
      else setErro(r.erro);
    } catch {
      setErro("Não foi possível enviar. Tente novamente.");
    } finally {
      setEnviando(null);
    }
  }

  function linha(item: { key: string; titulo: string; subtitulo: string; capa: string | null; chave: string; enviar: () => void }) {
    return (
      <div key={item.key} className="flex items-center gap-3 rounded-2xl px-2 py-2 transition hover:bg-white/[.045]">
        {item.capa ? <img src={item.capa} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" /> : <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-lg text-violet-200">♫</div>}
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-white">{item.titulo}</p><p className="truncate text-xs text-white/40">{item.subtitulo}</p></div>
        <button type="button" disabled={enviando !== null} onClick={item.enviar} aria-label={`Adicionar ${item.titulo} à conversa`} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-violet-400/25 bg-violet-500/10 text-lg text-violet-200 transition hover:bg-violet-500/25 disabled:opacity-40">{enviando === item.chave ? <IconeCarregando /> : <IconeMais className="h-4 w-4" />}</button>
      </div>
    );
  }

  const tabs: { id: Aba; nome: string }[] = [
    { id: "recentes", nome: "Recentes" },
    { id: "musicas", nome: "Músicas" },
    { id: "albuns", nome: "Álbuns" },
    { id: "artistas", nome: "Artistas" },
  ];

  return (
    <>
      <button type="button" onClick={() => void abrir()} aria-label="Adicionar música ou álbum" title="Adicionar música ou álbum" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[.04] text-white/75 transition hover:border-violet-400/40 hover:bg-violet-500/15 hover:text-violet-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">
        <IconeMais className="h-5 w-5" />
      </button>
      {aberto && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-3 backdrop-blur-md sm:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget) setAberto(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="titulo-seletor-musica" className="flex max-h-[min(88dvh,760px)] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#12101a] shadow-[0_24px_100px_rgba(0,0,0,.65)]">
            <header className="flex items-center justify-between gap-3 border-b border-white/10 p-5 sm:px-6">
              <div><p className="text-[10px] font-semibold uppercase tracking-[.2em] text-violet-300">SoundProfile Direct</p><h2 id="titulo-seletor-musica" className="mt-1 text-lg font-semibold text-white">Adicionar à conversa</h2><p className="mt-1 text-sm text-white/45">Escolha algo para compartilhar.</p></div>
              <button type="button" onClick={() => setAberto(false)} aria-label="Fechar" className="rounded-full border border-white/10 px-3 py-2 text-white/50 transition hover:bg-white/10 hover:text-white">✕</button>
            </header>
            <div className="border-b border-white/10 p-4 sm:px-6">
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void buscar(); }}>
                <input value={termo} onChange={(e) => setTermo(e.target.value)} autoFocus placeholder="Pesquisar música, álbum ou artista..." className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[.05] px-3.5 py-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-violet-500" />
                <button type="submit" disabled={buscando || !termo.trim()} className="rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50">{buscando ? "..." : "Buscar"}</button>
              </form>
              <div role="tablist" aria-label="Categorias de conteúdo" className="mt-4 flex gap-2">
                {tabs.map((t) => <button key={t.id} type="button" role="tab" aria-selected={aba === t.id} onClick={() => setAba(t.id)} className={`rounded-full px-4 py-2 text-xs font-semibold transition ${aba === t.id ? "bg-violet-500/20 text-violet-100 ring-1 ring-violet-400/30" : "bg-white/[.04] text-white/45 hover:bg-white/[.08] hover:text-white"}`}>{t.nome}</button>)}
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
              {buscando && <p className="py-8 text-center text-sm text-white/40">Pesquisando no catálogo...</p>}
              {!buscando && aba === "recentes" && (
                <section><h3 className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-white/40">Ouvidas recentemente no Spotify</h3>
                  {carregandoRecentes && <p className="py-8 text-center text-sm text-white/40">Carregando seu histórico...</p>}
                  {!carregandoRecentes && recentes.length === 0 && <p className="py-8 text-center text-sm text-white/40">Ainda não há músicas recentes registradas. Pesquise no catálogo para enviar uma.</p>}
                  {recentes.map((m) => linha({ key: m.spotifyId, titulo: m.titulo, subtitulo: m.artista + (m.album ? " · " + m.album : ""), capa: m.capa, chave: `spotify-${m.spotifyId}`, enviar: () => void enviarSpotify(m) }))}
                </section>
              )}
              {!buscando && aba === "musicas" && (
                <section>
                  <h3 className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-white/40">Músicas do catálogo</h3>
                  {resultados.musicas.map((m) => linha({ key: String(m.id), titulo: m.titulo, subtitulo: m.artista, capa: m.capa, chave: `musica-${m.id}`, enviar: () => void enviar("musica", m) }))}
                  {resultados.spotify.map((m) => linha({ key: m.spotifyId, titulo: m.titulo, subtitulo: m.artista + " · " + m.album, capa: m.capa, chave: `spotify-${m.spotifyId}`, enviar: () => void enviarSpotify(m) }))}
                  {!resultados.musicas.length && !resultados.spotify.length && <p className="py-8 text-center text-sm text-white/40">Pesquise para encontrar músicas.</p>}
                </section>
              )}
              {!buscando && aba === "albuns" && (
                <section>
                  <h3 className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-white/40">Álbuns do catálogo</h3>
                  {resultados.albuns.map((a) => linha({ key: String(a.id), titulo: a.titulo, subtitulo: a.artista, capa: a.capa, chave: `album-${a.id}`, enviar: () => void enviar("album", a) }))}
                  {!resultados.albuns.length && <p className="py-8 text-center text-sm text-white/40">Pesquise para encontrar álbuns.</p>}
                </section>
              )}
              {!buscando && aba === "artistas" && (
                <section>
                  <h3 className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-white/40">Artistas do catálogo</h3>
                  {resultados.artistas.map((a) => linha({ key: String(a.id), titulo: a.titulo, subtitulo: "Artista", capa: a.capa, chave: `artista-${a.id}`, enviar: () => void enviar("artista", a) }))}
                  {!resultados.artistas.length && <p className="py-8 text-center text-sm text-white/40">Pesquise para encontrar artistas.</p>}
                </section>
              )}
              {erro && <p role="alert" className="mt-3 rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-200">{erro}</p>}
            </div>
            <footer className="border-t border-white/10 px-5 py-3 text-xs text-white/35 sm:px-6">O conteúdo será enviado diretamente nesta conversa.</footer>
          </section>
        </div>
      )}
    </>
  );
}
