"use server";

import { redirect } from "next/navigation";
import { exigirLogin } from "@/lib/sessao";
import { atualizarPersonalizacao, type MudancaImagem } from "@/lib/perfis";
import { ImagemInvalidaError, processarImagem } from "@/lib/imagens";
import { lerBalao, lerEnfeite, lerMoldura } from "@/lib/molduras";

const LIMITES_BYTES = { avatar: 2 * 1024 * 1024, banner: 10 * 1024 * 1024 } as const;

export type EstadoPersonalizacao = {
  erros: { avatar?: string; banner?: string };
  erroGeral?: string;
};

// undefined = não mexer, null = remover, Buffer = nova imagem.
async function lerImagem(formData: FormData, campo: "avatar" | "banner", rotulo: string): Promise<MudancaImagem> {
  if (formData.get(`remover_${campo}`) === "on") return null;

  const arquivo = formData.get(campo);
  if (!(arquivo instanceof File) || arquivo.size === 0) return undefined;

  if (arquivo.size > LIMITES_BYTES[campo]) {
    throw new ImagemInvalidaError(`${rotulo} muito grande. O limite é ${LIMITES_BYTES[campo] / 1024 / 1024} MB.`);
  }
  return processarImagem(arquivo, campo, { animada: true }); // o perfil aceita GIF animado
}

// Aba "Personalização": foto de perfil, banner, moldura e balão de fala.
export async function salvarPersonalizacao(
  _anterior: EstadoPersonalizacao,
  formData: FormData,
): Promise<EstadoPersonalizacao> {
  const usuario = await exigirLogin();

  const erros: EstadoPersonalizacao["erros"] = {};
  let avatar: MudancaImagem;
  let banner: MudancaImagem;
  for (const campo of ["avatar", "banner"] as const) {
    try {
      const imagem = await lerImagem(formData, campo, campo === "avatar" ? "Foto" : "Banner");
      if (campo === "avatar") avatar = imagem;
      else banner = imagem;
    } catch (erro) {
      if (erro instanceof ImagemInvalidaError) erros[campo] = erro.message;
      else throw erro;
    }
  }
  if (Object.keys(erros).length > 0) return { erros };

  try {
    await atualizarPersonalizacao(usuario.idUsuario, {
      avatar,
      banner,
      // Só ids da lista permitida são gravados; qualquer outro valor vira "sem moldura".
      moldura: lerMoldura(formData.get("moldura")),
      balao: lerBalao(formData.get("balao")),
      enfeite: lerEnfeite(formData.get("enfeite")),
      bannerPosX: Math.min(100, Math.max(0, Number.isFinite(Number(formData.get("bannerPosX"))) ? Number(formData.get("bannerPosX")) : 50)),
      bannerPosY: Math.min(100, Math.max(0, Number.isFinite(Number(formData.get("bannerPosY"))) ? Number(formData.get("bannerPosY")) : 50)),
      bannerZoom: Math.min(200, Math.max(100, Number.isFinite(Number(formData.get("bannerZoom"))) ? Number(formData.get("bannerZoom")) : 100)),
    });
  } catch (erro) {
    console.error("Falha ao salvar a personalização:", erro);
    return { erros: {}, erroGeral: "Não foi possível salvar. Tente novamente." };
  }

  redirect(`/perfil/${usuario.username}`);
}
