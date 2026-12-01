
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { api, ApiError } from "@/lib/api";
const COOKIE_CADASTRO = "sp_google_cadastro";

export async function POST(req: Request) {
  const jar = await cookies();
  const tokenCadastro = jar.get(COOKIE_CADASTRO)?.value;

  if (!tokenCadastro) {
    return NextResponse.json(
      { mensagem: "Cadastro temporário inválido ou expirado." },
      { status: 401 }
    );
  }

  try {
    const corpo = await req.json();

    const resultado = await api<{ email: string; mensagem: string }>(
      "/api/auth/google/finalizar",
      {
        method: "POST",
        body: JSON.stringify({
          tokenCadastro,
          username: corpo.username,
        }),
      }
    );

    jar.delete(COOKIE_CADASTRO);

    return NextResponse.json({
      sucesso: true,
      email: resultado.email,
      mensagem: resultado.mensagem,
    });
  } catch (erro) {
    if (erro instanceof ApiError) {
      if (erro.status === 401) {
        jar.delete(COOKIE_CADASTRO);
      }

      return NextResponse.json(
        {
          codigo: erro.codigo,
          mensagem: erro.message,
          campos: erro.campos,
        },
        { status: erro.status || 500 }
      );
    }

    console.error("Falha ao finalizar cadastro com Google:", erro);

    return NextResponse.json(
      { mensagem: "Não foi possível finalizar seu cadastro." },
      { status: 500 }
    );
  }
}
