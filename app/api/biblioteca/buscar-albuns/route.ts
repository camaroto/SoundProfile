import { NextRequest, NextResponse } from "next/server";
import { listarAlbuns } from "@/lib/catalogo";
import { api } from "@/lib/api";
import { obterUsuarioLogado } from "@/lib/sessao";

type AlbumSpotify = {
  spotifyId: string;
  titulo: string;
  artista: string;
  capa: string | null;
  ano: number | null;
  idAlbum?: number | null;
  slug?: string | null;
};

export async function GET(request: NextRequest) {
  const usuario = await obterUsuarioLogado();
  if (!usuario) return NextResponse.json({ erro: "Faça login para pesquisar álbuns." }, { status: 401 });

  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return NextResponse.json({ itens: [] });

  try {
    const [catalogo, spotify] = await Promise.all([
      listarAlbuns({ q, limite: 30 }),
      api<AlbumSpotify[]>(`/api/spotify/albuns/search?q=${encodeURIComponent(q)}`).catch(() => []),
    ]);

    const normalizar = (valor: string) => valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const itens: Array<{
      idAlbum: number | null;
      slug: string | null;
      titulo: string;
      artista: string;
      capa: string | null;
      ano: number | null;
      spotifyId: string | null;
    }> = catalogo.itens.map((a) => ({
      idAlbum: a.idAlbum,
      slug: a.slug,
      titulo: a.titulo,
      artista: a.artista,
      capa: a.capa,
      ano: a.ano,
      spotifyId: null as string | null,
    }));
    const existentes = new Set(itens.map((a) => normalizar(a.titulo) + "|" + normalizar(a.artista)));

    for (const a of spotify) {
      const chave = normalizar(a.titulo) + "|" + normalizar(a.artista);
      if (existentes.has(chave)) continue;
      existentes.add(chave);
      itens.push({
        idAlbum: a.idAlbum ?? null,
        slug: a.slug ?? null,
        titulo: a.titulo,
        artista: a.artista,
        capa: a.capa,
        ano: a.ano,
        spotifyId: a.spotifyId,
      });
    }

    return NextResponse.json({ itens: itens.slice(0, 100) });
  } catch (erro) {
    console.error("Erro ao pesquisar álbuns no catálogo e Spotify:", erro);
    return NextResponse.json({ erro: "Não foi possível pesquisar agora. Tente novamente." }, { status: 502 });
  }
}
