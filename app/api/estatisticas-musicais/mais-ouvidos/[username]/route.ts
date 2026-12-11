import { NextResponse } from "next/server";
import { api } from "@/lib/api";
import { respostaDeErro } from "@/lib/erro-rota";
import type { MaisOuvidos } from "@/lib/mais-ouvidos";

const PERIODOS = new Set(["30d", "6m", "1a", "tudo"]);

export async function GET(req: Request, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const periodo = new URL(req.url).searchParams.get("periodo") ?? "tudo";
  if (!PERIODOS.has(periodo)) {
    return NextResponse.json({ mensagem: "Período inválido." }, { status: 400 });
  }
  try {
    const dados = await api<MaisOuvidos>(
      `/api/estatisticas-musicais/publico/${encodeURIComponent(username)}/mais-ouvidos?periodo=${periodo}`,
    );
    return NextResponse.json(dados);
  } catch (erro) {
    return respostaDeErro(erro, "Não foi possível carregar os mais ouvidos.");
  }
}
