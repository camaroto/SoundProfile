import { NextResponse } from "next/server";
import { obterTokenSessao } from "@/lib/sessao";

const API_URL = (process.env.API_URL || "http://localhost:8080").replace(/\/+$/, "");

export async function GET(req: Request) {
  const token = await obterTokenSessao();
  if (!token) return NextResponse.redirect(new URL("/login", req.url));

  try {
    const resposta = await fetch(`${API_URL}/api/spotify/conectar`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!resposta.ok) {
      return NextResponse.redirect(new URL("/spotify/estatisticas?erro=configuracao", req.url));
    }

    const dados = await resposta.json() as { url?: string };
    if (!dados.url || !dados.url.startsWith("https://accounts.spotify.com/")) {
      return NextResponse.redirect(new URL("/spotify/estatisticas?erro=configuracao", req.url));
    }
    return NextResponse.redirect(dados.url);
  } catch {
    return NextResponse.redirect(new URL("/spotify/estatisticas?erro=servidor", req.url));
  }
}
