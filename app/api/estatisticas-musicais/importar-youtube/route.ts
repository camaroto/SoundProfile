import { NextResponse } from "next/server";
import { obterTokenSessao } from "@/lib/sessao";

export async function POST(req: Request) {
  const token = await obterTokenSessao();
  if (!token) return NextResponse.json({ mensagem: "Entre na sua conta." }, { status: 401 });

  const dados = await req.formData();
  const arquivo = dados.get("arquivo");
  if (!(arquivo instanceof File) || arquivo.size === 0 || arquivo.size > 5 * 1024 * 1024) {
    return NextResponse.json({ mensagem: "Selecione um JSON de até 5 MB." }, { status: 400 });
  }

  const corpo = new FormData();
  corpo.append("arquivo", arquivo);
  const base = (process.env.API_URL || "http://localhost:8080").replace(/\/+$/, "");
  try {
    const resposta = await fetch(`${base}/api/estatisticas-musicais/importar/youtube-music`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: corpo,
      cache: "no-store",
    });
    const resultado = await resposta.json().catch(() => ({}));
    return NextResponse.json(resultado, { status: resposta.status });
  } catch {
    return NextResponse.json({ mensagem: "Não foi possível conectar à API." }, { status: 502 });
  }
}
