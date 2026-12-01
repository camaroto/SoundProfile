import { NextRequest, NextResponse } from "next/server";
import { listarAlbuns } from "@/lib/catalogo";
import { obterUsuarioLogado } from "@/lib/sessao";

export async function GET(request: NextRequest) {
  const usuario = await obterUsuarioLogado();
  if (!usuario) return NextResponse.json({ erro: "Faça login para pesquisar álbuns." }, { status: 401 });

  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return NextResponse.json({ itens: [] });

  const resultado = await listarAlbuns({ q, limite: 12 });
  return NextResponse.json({ itens: resultado.itens.map((a) => ({
    idAlbum: a.idAlbum, slug: a.slug, titulo: a.titulo, artista: a.artista, capa: a.capa, ano: a.ano,
  })) });
}
