import { NextResponse } from "next/server";
import { api } from "@/lib/api";
import { obterTokenSessao } from "@/lib/sessao";

export async function GET(req: Request) {
  const token = await obterTokenSessao();
  if (!token) return NextResponse.json({ erro: "Não autenticado." }, { status: 401 });
  try {
    const resultado = await api("/api/soundcloud/conectar/sincronizar", {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    });
    return NextResponse.json(resultado);
  } catch {
    return NextResponse.json({ erro: "Não foi possível consultar a plataforma." }, { status: 502 });
  }
}
