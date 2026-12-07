import { NextResponse } from "next/server";
import { api } from "@/lib/api";
import { obterTokenSessao } from "@/lib/sessao";

export async function GET() {
  const token = await obterTokenSessao();
  if (!token) return NextResponse.json({ conectado: false }, { status: 401 });
  try {
    const status = await api<{ conectado: boolean }>("/api/spotify/conectar/status", {
      headers: { Authorization: `Bearer ${token}` },
    });
    return NextResponse.json(status);
  } catch {
    return NextResponse.json({ conectado: false }, { status: 502 });
  }
}
