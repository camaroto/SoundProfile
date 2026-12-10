import { NextResponse } from "next/server";
import { api } from "@/lib/api";
import { obterTokenSessao } from "@/lib/sessao";
import type { StatusSpotify } from "@/lib/spotify-status";

export async function GET() {
  const token = await obterTokenSessao();
  if (!token) return NextResponse.json({ conectado: false }, { status: 401 });
  try {
    const status = await api<StatusSpotify>("/api/spotify/conectar/status", {
      headers: { Authorization: `Bearer ${token}` },
    });
    return NextResponse.json(status);
  } catch {
    return NextResponse.json({ conectado: false }, { status: 502 });
  }
}
