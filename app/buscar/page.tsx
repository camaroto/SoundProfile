import type { Metadata } from "next";
import Link from "next/link";

import { api } from "@/lib/api";
import { listarAlbuns, listarArtistas, listarMusicas } from "@/lib/catalogo";
import { listarMembros } from "@/lib/comunidade";

import FormBusca from "@/app/components/form-busca";
import { card, botaoPequeno, CartaoAlbum, CartaoArtista, Capa, Container, EstadoVazio, LinhaMusica, TituloSecao } from "@/app/components/ui";

import LinhaSpotify, { type SpotifyMusica } from "./linha-spotify";
import { importarArtistaSpotify } from "./actions";

export const metadata: Metadata = {
  title: "Buscar | SoundProfile",
};

type Props = { searchParams: Promise<{ q?: string; erro?: string }> };
type SpotifyArtista = { spotifyId: string; nome: string; imagem: string | null; slug: string | null };

// "Numb (Remastered)" e "numb" contam como a mesma música ao tirar do Spotify o que o catálogo já mostra.
const chave = (titulo: string, artista: string) =>
  `${titulo}|${artista}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, " ")
    .replace(/[^a-z0-9|]+/g, " ")
    .trim();

export default async function BuscarPage({ searchParams }: Props) {
  const parametros = await searchParams;
  const q = (parametros.q ?? "").trim().slice(0, 80);

  const [artistas, musicas, membros, noSpotify, artistasSpotify] = q
    ? await Promise.all([
        listarArtistas({ q, limite: 6 }),
        listarMusicas({ q, limite: 8 }),
        listarMembros({ q, limite: 8 }),
        api<SpotifyMusica[]>(`/api/spotify/search?q=${encodeURIComponent(q)}`).catch(() => [] as SpotifyMusica[]),
        api<SpotifyArtista[]>(`/api/spotify/artistas/search?q=${encodeURIComponent(q)}`).catch(() => [] as SpotifyArtista[]),
      ])
    : [null, null, null, [] as SpotifyMusica[], [] as SpotifyArtista[]];

  // Ao pesquisar um artista já cadastrado, sincroniza seu catálogo antes de consultar os álbuns.
  if (q && artistas?.itens.length) {
    await Promise.all(
      artistas.itens.map((artista) =>
        api<number>(`/api/spotify/artistas/${artista.idArtista}/albuns/sincronizar`, {
          method: "POST",
        }).catch(() => 0),
      ),
    );
  }

  const albuns = q ? await listarAlbuns({ q, limite: 8 }) : null;
  const jaNoCatalogo = new Set((musicas?.itens ?? []).map((m) => chave(m.titulo, m.artista)));
  const spotifyNovas = noSpotify.filter((m) => !jaNoCatalogo.has(chave(m.nome, m.artista)));
  const artistasNovos = artistasSpotify.filter((a) => !(artistas?.itens ?? []).some((local) => chave(local.nome, "") === chave(a.nome, "")));
  const nada = q && artistas!.total + albuns!.total + musicas!.total + membros!.length + spotifyNovas.length + artistasNovos.length === 0;

  return (
    <main className="min-h-screen bg-[#09090b] text-white">
      <Container className="py-10">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Buscar</h1>

        <div className="mt-6">
          <FormBusca q={q} autoFocus />
        </div>

        {parametros.erro && (
          <p role="alert" className="mt-6 max-w-xl rounded-xl border border-red-500/25 bg-red-500/10 p-4 text-sm text-red-300">
            {parametros.erro}
          </p>
        )}

        {!q && <p className="mt-8 text-sm text-white/45">Digite um nome para buscar.</p>}

        {q && membros!.length > 0 && (
          <details className="group relative mt-4 w-fit">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-2.5 text-sm font-semibold text-violet-200 transition hover:border-violet-400/60 hover:bg-violet-500/15 [&::-webkit-details-marker]:hidden">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              Membros encontrados
              <span className="rounded-full bg-violet-400/20 px-2 py-0.5 text-xs">{membros!.length}</span>
              <span aria-hidden="true" className="text-xs transition group-open:rotate-180">⌄</span>
            </summary>
            <div className="absolute left-0 top-full z-30 mt-2 w-[min( min( calc(100vw - 2rem), 22rem), 22rem)] overflow-hidden rounded-2xl border border-white/10 bg-[#15151b] p-2 shadow-2xl shadow-black/50">
              <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-white/40">Pessoas com “{q}”</p>
              <ul className="max-h-80 overflow-y-auto">
                {membros!.map((m) => (
                  <li key={m.idUsuario}>
                    <Link href={`/perfil/${m.username}`} className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-white/[0.06]">
                      <Capa src={m.avatar} nome={m.nomeExibicao || m.username} alt="" className="h-10 w-10 shrink-0 rounded-full" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-white">{m.nomeExibicao || m.username}</span>
                        <span className="block truncate text-xs text-white/40">@{m.username}</span>
                      </span>
                      <span aria-hidden="true" className="text-white/30">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href={`/membros?q=${encodeURIComponent(q)}`} className="mt-1 block rounded-xl border-t border-white/[0.06] px-3 py-3 text-center text-xs font-semibold text-violet-300 transition hover:bg-white/[0.04] hover:text-white">
                Ver todos os membros →
              </Link>
            </div>
          </details>
        )}

        {nada && (
          <div className="mt-8">
            <EstadoVazio titulo={`Nada encontrado para “${q}”`} texto="Confira a grafia ou tente outro termo." />
          </div>
        )}

        {q && !nada && (
          <div className="mt-10 space-y-12">
            {artistas!.itens.length > 0 && (
              <section>
                <TituloSecao titulo="Artistas" />
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                  {artistas!.itens.map((a) => <CartaoArtista key={a.idArtista} artista={a} />)}
                </div>
              </section>
            )}

            {artistasNovos.length > 0 && (
              <section>
                <TituloSecao titulo="Artistas no Spotify" descricao="Encontre o artista e abra seu catálogo completo." />
                <ul className={`${card} overflow-hidden`}>
                  {artistasNovos.map((a) => (
                    <li key={a.spotifyId} className="flex items-center gap-3 border-b border-white/[0.06] px-4 py-3 last:border-0">
                      <Capa src={a.imagem} nome={a.nome} alt="" className="h-12 w-12 shrink-0 rounded-full" />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{a.nome}</span>
                      <form action={importarArtistaSpotify}>
                        <input type="hidden" name="spotifyId" value={a.spotifyId} />
                        <input type="hidden" name="q" value={q} />
                        <button type="submit" className={botaoPequeno}>Ver artista</button>
                      </form>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {albuns!.itens.length > 0 && (
              <section>
                <TituloSecao titulo="Álbuns" />
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {albuns!.itens.map((a) => <CartaoAlbum key={a.idAlbum} album={a} />)}
                </div>
                <div className="mt-5 flex flex-wrap gap-3">
                  {artistas!.itens.map((artista) => (
                    <Link key={artista.idArtista} href={`/artista/${artista.slug}/albuns`} className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 px-4 py-2 text-xs font-semibold text-violet-300 transition hover:border-violet-400 hover:bg-violet-500/10 hover:text-white">
                      Mostrar todos os álbuns de {artista.nome}<span aria-hidden="true">→</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {musicas!.itens.length > 0 && (
              <section>
                <TituloSecao titulo="Músicas" />
                <ul className={`${card} overflow-hidden`}>
                  {musicas!.itens.map((m) => <LinhaMusica key={m.idMusica} musica={m} avaliar />)}
                </ul>
              </section>
            )}

            {spotifyNovas.length > 0 && (
              <section>
                <TituloSecao titulo="Mais no Spotify" descricao="Toque em Avaliar para trazer a música para o SoundProfile." />
                <ul className={`${card} overflow-hidden`}>
                  {spotifyNovas.map((m) => <LinhaSpotify key={m.spotifyId} musica={m} q={q} />)}
                </ul>
                <p className="mt-3 text-xs text-white/35">Dados do Spotify. Prévias de 30 segundos fornecidas pelo Deezer.</p>
              </section>
            )}
          </div>
        )}
      </Container>
    </main>
  );
}
