import { NextResponse } from "next/server";
import { api } from "@/lib/api";
import { respostaDeErro } from "@/lib/erro-rota";
import { obterTokenSessao } from "@/lib/sessao";

const LIMITE_LOTE = 2000;

/** Recebe um lote já convertido pelo navegador e repassa à API (o arquivo inteiro passaria do limite da hospedagem). */
export async function POST(req: Request) {
  const token = await obterTokenSessao();
  if (!token) return NextResponse.json({ mensagem: "Entre na sua conta." }, { status: 401 });

  const lote: unknown = await req.json().catch(() => null);
  if (!Array.isArray(lote) || lote.length === 0 || lote.length > LIMITE_LOTE) {
    return NextResponse.json({ mensagem: `Envie de 1 a ${LIMITE_LOTE} reproduções por vez.` }, { status: 400 });
  }

  try {
    const resultado = await api("/api/estatisticas-musicais/importar/spotify", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(lote),
    });
    return NextResponse.json(resultado);
  } catch (erro) {
    return respostaDeErro(erro, "Não foi possível importar este lote.");
  }
}
