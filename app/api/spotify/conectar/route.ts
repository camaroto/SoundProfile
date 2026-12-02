import { NextResponse } from "next/server";
import { api } from "@/lib/api";
import { obterTokenSessao } from "@/lib/sessao";

// A sessão fica em cookie HttpOnly no site; esta rota a encaminha à API sem expor o token ao navegador.
export async function GET(req: Request) {
  const token = await obterTokenSessao();
  if (!token) return NextResponse.redirect(new URL("/login", req.url));

  try {
    const resposta = await api<{ url: string }>("/api/spotify/conectar/iniciar", {
      headers: { Authorization: `Bearer ${token}` },
    });
    return NextResponse.redirect(resposta.url);
  } catch {
    return NextResponse.redirect(new URL("/perfil/editar?spotify=erro", req.url));
  }
}
