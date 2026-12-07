import { NextResponse } from "next/server";
import { api } from "@/lib/api";
import { obterTokenSessao } from "@/lib/sessao";

export async function GET() {
  const token = await obterTokenSessao();
  if (!token) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  try {
    const resultado = await api("/api/spotify/conectar/sincronizar", {
      headers: { Authorization: `Bearer ${token}` },
    });
    return NextResponse.json(resultado);
  } catch {
    return NextResponse.json({ erro: "Não foi possível importar o histórico recente." }, { status: 502 });
  }
}
