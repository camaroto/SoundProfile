import { api } from "@/lib/api";
import { listarArtistas, listarMusicas } from "@/lib/catalogo";
import type { Sugestao } from "@/lib/sugestoes-tipos";

type MusicaSpotify = { spotifyId: string; nome: string; artista: string; album: string; imagem: string | null };

const MAX_SUGESTOES = 8;
const TEMPO_MAXIMO_SPOTIFY_MS = 2500;

// Cache curto do Spotify: quem digita "november" faz várias buscas parecidas e o Spotify limita as requisições.
const cacheSpotify = new Map<string, { expiraEm: number; itens: MusicaSpotify[] }>();

const normalizar = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

async function buscarNoSpotify(q: string): Promise<MusicaSpotify[]> {
  const chave = normalizar(q);
  const guardado = cacheSpotify.get(chave);
  if (guardado && guardado.expiraEm > Date.now()) return guardado.itens;

  const limite = new Promise<MusicaSpotify[]>((resolve) => setTimeout(() => resolve([]), TEMPO_MAXIMO_SPOTIFY_MS));
  const busca = api<MusicaSpotify[]>(`/api/spotify/search?q=${encodeURIComponent(q)}`).catch(() => [] as MusicaSpotify[]);
  const itens = await Promise.race([busca, limite]);

  if (cacheSpotify.size > 200) cacheSpotify.clear();
  if (itens.length > 0) cacheSpotify.set(chave, { expiraEm: Date.now() + 60_000, itens });
  return itens;
}

// Sugestões enquanto a pessoa digita: primeiro as músicas do catálogo, depois as do Spotify
// (que ainda não estão no catálogo) e por fim artistas. Nunca falha: sem resultado, volta lista vazia.
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 60);
  if (q.length < 2) return Response.json([] satisfies Sugestao[]);

  const [musicas, artistas, noSpotify] = await Promise.all([
    listarMusicas({ q, limite: 5 }).catch(() => null),
    listarArtistas({ q, limite: 3 }).catch(() => null),
    buscarNoSpotify(q),
  ]);

  const sugestoes: Sugestao[] = [];
  const jaTem = new Set<string>();

  for (const m of musicas?.itens ?? []) {
    jaTem.add(`${normalizar(m.titulo)}|${normalizar(m.artista)}`);
    sugestoes.push({ tipo: "musica", titulo: m.titulo, subtitulo: m.artista, imagem: m.capa, href: `/musica/${m.slug}`, spotify: false });
  }

  for (const m of noSpotify) {
    if (sugestoes.length >= MAX_SUGESTOES - 1) break;
    if (jaTem.has(`${normalizar(m.nome)}|${normalizar(m.artista)}`)) continue;
    sugestoes.push({
      tipo: "musica",
      titulo: m.nome,
      subtitulo: m.artista,
      imagem: m.imagem,
      href: `/buscar?${new URLSearchParams({ q: `${m.nome} ${m.artista}` })}`,
      spotify: true,
    });
  }

  for (const a of artistas?.itens ?? []) {
    if (sugestoes.length >= MAX_SUGESTOES) break;
    sugestoes.push({ tipo: "artista", titulo: a.nome, subtitulo: "Artista", imagem: a.imagem, href: `/artista/${a.slug}`, spotify: false });
  }

  return Response.json(sugestoes, { headers: { "Cache-Control": "private, max-age=30" } });
}
