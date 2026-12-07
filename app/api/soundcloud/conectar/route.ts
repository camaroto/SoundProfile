import { NextResponse } from "next/server";
import { api } from "@/lib/api";
import { obterTokenSessao } from "@/lib/sessao";

export async function GET(req: Request) {
  const token = await obterTokenSessao();
  if (!token) return NextResponse.redirect(new URL("/login", req.url));
  try {
    const resposta = await api<{ url: string }>("/api/soundcloud/conectar/iniciar", {
      headers: { Authorization: `Bearer ${token}` },
    });
    return NextResponse.redirect(resposta.url);
  } catch {
    return NextResponse.redirect(new URL("/perfil/editar?erro_plataforma=configuracao", req.url));
  }
}
