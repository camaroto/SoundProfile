import { obterUsuarioLogado } from "@/lib/sessao";
import { query } from "@/lib/db";
import { carregarConversa } from "@/lib/mensagens";

const SEM_CACHE = { "Cache-Control": "no-store" };

export async function GET() {
  const usuario = await obterUsuarioLogado();
  if (!usuario) return Response.json({ erro: "Não autenticado." }, { status: 401, headers: SEM_CACHE });

  await query("DELETE FROM DigitandoConversa WHERE atualizadoEm < now() - interval '8 seconds'");
  const linhas = await query<{ idconversa: number }>(
    `SELECT dc.idConversa
       FROM DigitandoConversa dc
       JOIN ParticipanteConversa pc ON pc.idConversa = dc.idConversa AND pc.idUsuario = $1
      WHERE dc.idUsuario <> $1 AND dc.atualizadoEm > now() - interval '8 seconds'`,
    [usuario.idUsuario],
  );
  return Response.json({ conversas: linhas.map((x) => x.idconversa) }, { headers: SEM_CACHE });
}

async function alterar(req: Request, removendo: boolean) {
  const usuario = await obterUsuarioLogado();
  if (!usuario) return Response.json({ erro: "Não autenticado." }, { status: 401, headers: SEM_CACHE });
  let corpo: { idConversa?: number };
  try { corpo = await req.json(); } catch { return Response.json({ erro: "Requisição inválida." }, { status: 400, headers: SEM_CACHE }); }
  const idConversa = corpo.idConversa;
  if (!Number.isInteger(idConversa) || !idConversa || idConversa < 1) {
    return Response.json({ erro: "Conversa inválida." }, { status: 400, headers: SEM_CACHE });
  }
  const conversa = await carregarConversa(usuario.idUsuario, idConversa);
  if (!conversa) return Response.json({ erro: "Conversa não encontrada." }, { status: 404, headers: SEM_CACHE });

  if (removendo) {
    await query("DELETE FROM DigitandoConversa WHERE idConversa = $1 AND idUsuario = $2", [idConversa, usuario.idUsuario]);
  } else {
    await query(
      `INSERT INTO DigitandoConversa (idConversa, idUsuario, atualizadoEm)
       VALUES ($1, $2, now())
       ON CONFLICT (idConversa, idUsuario) DO UPDATE SET atualizadoEm = now()`,
      [idConversa, usuario.idUsuario],
    );
  }
  return Response.json({ ok: true }, { headers: SEM_CACHE });
}

export async function POST(req: Request) { return alterar(req, false); }
export async function DELETE(req: Request) { return alterar(req, true); }
