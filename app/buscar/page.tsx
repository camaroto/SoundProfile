import type { Metadata } from "next";
import Link from "next/link";

import { api } from "@/lib/api";
import { listarAlbuns, listarArtistas, listarMusicas } from "@/lib/catalogo";
import { listarMembros } from "@/lib/comunidade";
import { obterUsuarioLogado } from "@/lib/sessao";
import { favoritosDoUsuario } from "@/lib/avaliacoes";

import FormBusca from "@/app/components/form-busca";
import { card, botaoPequeno, CartaoAlbum, CartaoArtista, Capa, Container, EstadoVazio, LinhaMusica, TituloSecao } from "@/app/components/ui";

import LinhaSpotify, { type SpotifyMusica } from "./linha-spotify";
import PainelMembrosBusca from "./painel-membros-busca";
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
  const usuario = await obterUsuarioLogado();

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
  const idsAlbunsFavoritos = new Set(usuario ? (await favoritosDoUsuario(usuario.idUsuario, 200)).filter((item) => item.tipo === "album").map((item) => item.slug) : []);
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

        {q && membros!.length > 0 && <PainelMembrosBusca membros={membros!} q={q} />}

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
                  {albuns!.itens.map((a) => <CartaoAlbum key={a.idAlbum} album={{ ...a, favorito: usuario ? idsAlbunsFavoritos.has(a.slug) : undefined }} />)}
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
