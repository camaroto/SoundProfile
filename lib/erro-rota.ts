import "server-only";
import { NextResponse } from "next/server";
import { ApiError } from "@/lib/api";

/**
 * Converte o erro da API em resposta JSON para o navegador, preservando status, código e mensagem
 * (ex.: SPOTIFY_RECONECTAR). Sem isso, qualquer falha virava um 502 genérico e a tela não sabia o que fazer.
 */
export function respostaDeErro(erro: unknown, mensagemPadrao: string) {
  if (erro instanceof ApiError && erro.status > 0) {
    return NextResponse.json({ mensagem: erro.message, codigo: erro.codigo }, { status: erro.status });
  }
  return NextResponse.json({ mensagem: mensagemPadrao, codigo: "API_INDISPONIVEL" }, { status: 502 });
}
