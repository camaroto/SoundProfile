"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { compartilharConteudoAction, compartilharMusicaSpotifyAction, listarDestinatariosCompartilhamentoAction } from "@/app/social/actions";

type Destinatario = { idUsuario: number; username: string; nome: string; avatar: string | null };

export default function BotaoCompartilhar({
  tipo, idItem, spotifyId, capa, titulo, artista,
}: {
  tipo: "musica" | "album" | "artista";
  idItem?: number;
  spotifyId?: string;
  capa?: string | null;
  titulo: string;
  artista: string;
}) {
  const dialogId = useId();
  const [aberto, setAberto] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [enviando, setEnviando] = useState<number | null>(null);
  const [pessoas, setPessoas] = useState<Destinatario[]>([]);
  const [busca, setBusca] = useState("");
  const [erro, setErro] = useState("");
  const [enviado, setEnviado] = useState<string | null>(null);

  async function abrir() {
    setAberto(true);
    setErro("");
    setEnviado(null);
    setCarregando(true);
    try {
      const destinos = await listarDestinatariosCompartilhamentoAction();
      setPessoas(destinos ?? []);
      if (!destinos) setErro("Entre na sua conta para compartilhar.");
    } catch {
      setErro("Entre na sua conta para compartilhar.");
    } finally {
      setCarregando(false);
    }
  }

  async function enviar(idUsuario: number) {
    setEnviando(idUsuario);
    setErro("");
    try {
      const r = spotifyId
        ? await compartilharMusicaSpotifyAction(spotifyId, titulo, artista, capa ?? null, idUsuario)
        : idItem ? await compartilharConteudoAction(tipo, idItem, idUsuario) : { ok: false as const, erro: "Conteúdo inválido." };
      if (r.ok) setEnviado(r.url);
      else setErro(r.erro);
    } catch {
      setErro("Não foi possível compartilhar. Tente novamente.");
    } finally {
      setEnviando(null);
    }
  }

  const filtradas = pessoas.filter((p) => `${p.nome} ${p.username}`.toLowerCase().includes(busca.toLowerCase()));

  return (
    <>
      <button type="button" onClick={() => void abrir()} aria-label={`Compartilhar ${titulo}`} title="Compartilhar no Direct" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/60 text-lg text-white/70 shadow-sm transition duration-200 hover:scale-105 hover:border-violet-400/50 hover:bg-violet-600 hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M7 7h10v10" /></svg>
      </button>
      {aberto && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) setAberto(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby={dialogId} className="w-full max-w-md rounded-2xl border border-white/10 bg-[#12101a] p-5 shadow-[0_24px_100px_rgba(0,0,0,.65)]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 id={dialogId} className="text-lg font-semibold text-white">Compartilhar no Direct</h2>
                <p className="mt-1 truncate text-sm text-white/55">{titulo} · {artista}</p>
              </div>
              <button type="button" onClick={() => setAberto(false)} aria-label="Fechar" className="rounded-lg px-2 py-1 text-white/50 hover:bg-white/10 hover:text-white">✕</button>
            </div>
            {enviado ? (
              <div className="mt-6 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4">
                <p className="text-sm font-medium text-emerald-300">Conteúdo enviado!</p>
                <Link href={enviado} onClick={() => setAberto(false)} className="mt-3 inline-flex rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500">Abrir conversa</Link>
              </div>
            ) : (
              <>
                <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar quem você segue..." className="mt-5 w-full rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/35 focus:border-violet-500" />
                <div className="mt-3 max-h-72 space-y-1 overflow-y-auto">
                  {carregando && <p className="py-6 text-center text-sm text-white/45">Carregando pessoas...</p>}
                  {!carregando && filtradas.map((p) => (
                    <button key={p.idUsuario} type="button" disabled={enviando !== null} onClick={() => void enviar(p.idUsuario)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-white/[0.07] disabled:opacity-50">
                      {p.avatar ? <img src={p.avatar} alt="" className="h-10 w-10 rounded-full object-cover" /> : <span className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-600/30 text-sm font-semibold text-violet-200">{p.nome.slice(0,1).toUpperCase()}</span>}
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-white">{p.nome}</span><span className="block truncate text-xs text-white/40">@{p.username}</span></span>
                      <span className="text-xs text-violet-300">{enviando === p.idUsuario ? "Enviando..." : "Enviar"}</span>
                    </button>
                  ))}
                  {!carregando && !erro && pessoas.length === 0 && <p className="py-6 text-center text-sm text-white/45">Você ainda não segue ninguém para compartilhar.</p>}
                  {!carregando && pessoas.length > 0 && filtradas.length === 0 && <p className="py-6 text-center text-sm text-white/45">Ninguém encontrado.</p>}
                </div>
              </>
            )}
            {erro && <p role="alert" className="mt-3 text-sm text-red-300">{erro}</p>}
            <p className="mt-4 text-xs text-white/35">Você pode compartilhar com qualquer pessoa que segue.</p>
          </section>
        </div>
      )}
    </>
  );
}
