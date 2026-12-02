"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import { obterTokenSessao, exigirLogin } from "@/lib/sessao";
import { query } from "@/lib/db";

const STATUS_VALIDOS = ["QUERO_OUVIR", "OUVINDO", "JA_OUVI", "FAVORITO"] as const;
type StatusBiblioteca = typeof STATUS_VALIDOS[number];

export async function alterarPrivacidadeBibliotecaAction(formData: FormData): Promise<void> {
  const usuario = await exigirLogin();
  const publica = formData.get("publica") === "true";
  await query("UPDATE Perfil SET bibliotecaPublica = $2 WHERE idUsuario = $1", [usuario.idUsuario, publica]);
  revalidatePath("/biblioteca");
  revalidatePath(`/perfil/${usuario.username}`);
}

async function tokenObrigatorio() {
  const token = await obterTokenSessao();
  if (!token) redirect("/login");
  return token;
}

export async function salvarAlbumBibliotecaAction(formData: FormData): Promise<void> {
  const token = await tokenObrigatorio();
  const idAlbum = Number(formData.get("idAlbum"));
  const status = String(formData.get("status") ?? "");

  if (!Number.isInteger(idAlbum) || idAlbum <= 0 || !STATUS_VALIDOS.includes(status as StatusBiblioteca)) {
    redirect("/biblioteca?erro=dados");
  }

  await api<void>(`/api/biblioteca/albuns/${idAlbum}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ status }),
  });

  revalidatePath("/biblioteca");
  revalidatePath("/perfil/[username]/biblioteca", "page");
  revalidatePath("/album/[slug]", "page");
}

export async function removerAlbumBibliotecaAction(formData: FormData): Promise<void> {
  const token = await tokenObrigatorio();
  const idAlbum = Number(formData.get("idAlbum"));

  if (!Number.isInteger(idAlbum) || idAlbum <= 0) redirect("/biblioteca");

  await api<void>(`/api/biblioteca/albuns/${idAlbum}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });

  revalidatePath("/biblioteca");
  revalidatePath("/perfil/[username]/biblioteca", "page");
  revalidatePath("/album/[slug]", "page");
}
