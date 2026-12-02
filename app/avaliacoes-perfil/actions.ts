"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { obterUsuarioLogado } from "@/lib/sessao";
import { query } from "@/lib/db";
import { criarNotificacao } from "@/lib/notificacoes";

export type EstadoAvaliacaoPerfil = { erro?: string; ok?: boolean };

export async function salvarAvaliacaoPerfilAction(
  _anterior: EstadoAvaliacaoPerfil,
  formData: FormData,
): Promise<EstadoAvaliacaoPerfil> {
  const usuario = await obterUsuarioLogado();
  if (!usuario) redirect("/login");

  const idAvaliado = Number(formData.get("idAvaliado"));
  const nota = Number(formData.get("nota"));
  const comentario = String(formData.get("comentario") ?? "").replace(/\r\n/g, "\n").trim();

  if (!Number.isInteger(idAvaliado) || idAvaliado <= 0) return { erro: "Perfil inválido." };
  if (idAvaliado === usuario.idUsuario) return { erro: "Você não pode avaliar seu próprio perfil." };
  if (!Number.isFinite(nota) || nota < 0.5 || nota > 5 || Math.round(nota * 2) !== nota * 2) {
    return { erro: "Escolha uma nota de 0,5 a 5." };
  }
  if (comentario.length > 500) return { erro: "O comentário pode ter no máximo 500 caracteres." };

  try {
    const avaliacao = await query<{ idavaliacaoperfil: number }>(
      `INSERT INTO AvaliacaoPerfil (idAvaliador, idAvaliado, nota, comentario)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (idAvaliador, idAvaliado)
       DO UPDATE SET nota = EXCLUDED.nota, comentario = EXCLUDED.comentario, atualizadaEm = now()
       RETURNING idAvaliacaoPerfil`,
      [usuario.idUsuario, idAvaliado, nota, comentario],
    );
    const perfil = await query<{ username: string }>(
      "SELECT username FROM Usuario WHERE idUsuario = $1 AND status = 'ativa'",
      [idAvaliado],
    );
    if (!perfil[0]) return { erro: "Esse perfil não está mais disponível." };
    await criarNotificacao(idAvaliado, "avaliacao_perfil", usuario.idUsuario, avaliacao[0].idavaliacaoperfil);
    revalidatePath("/", "layout");
    revalidatePath("/social/notificacoes");
    revalidatePath(`/perfil/${perfil[0].username}`);
    revalidatePath("/membros");
    return { ok: true };
  } catch (erro) {
    console.error("Falha ao salvar avaliação de perfil:", erro);
    return { erro: "Não foi possível salvar sua avaliação. Tente novamente." };
  }
}
