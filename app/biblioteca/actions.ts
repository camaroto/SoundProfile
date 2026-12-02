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

export async function garantirAlbumNaBibliotecaAction(idAlbum: number, status: "QUERO_OUVIR" | "OUVINDO" | "JA_OUVI"): Promise<void> {
  const usuario = await exigirLogin();
  const token = await tokenObrigatorio();
  const existente = await query("SELECT 1 FROM BibliotecaAlbum WHERE idUsuario = $1 AND idAlbum = $2", [usuario.idUsuario, idAlbum]);
  if (existente.length === 0) {
    await api<void>(`/api/biblioteca/albuns/${idAlbum}`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    });
  }
  revalidatePath("/biblioteca");
  revalidatePath("/perfil/[username]/biblioteca", "page");
}

export type MusicaDaBiblioteca = {
  idMusica: number;
  slug: string;
  titulo: string;
  faixa: number | null;
  status: "QUERO_OUVIR" | "JA_OUVI" | null;
};

export async function importarAlbumSpotifyAction(spotifyId: string): Promise<{ idAlbum: number; slug: string | null }> {
  const token = await tokenObrigatorio();
  if (!/^[A-Za-z0-9]{22}$/.test(spotifyId)) throw new Error("Álbum inválido.");
  const album = await api<{ idAlbum: number; slug: string | null }>(`/api/spotify/albuns/${spotifyId}/importar`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!album.idAlbum) throw new Error("Não foi possível importar o álbum.");
  return album;
}

export async function listarMusicasBibliotecaAction(idAlbum: number): Promise<MusicaDaBiblioteca[]> {
  const token = await tokenObrigatorio();
  await api<number>(`/api/spotify/albuns/${idAlbum}/faixas/sincronizar`, { method: "POST" }).catch(() => 0);
  return api<MusicaDaBiblioteca[]>(`/api/biblioteca/albuns/${idAlbum}/musicas`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function removerMusicaBibliotecaAction(idMusica: number): Promise<void> {
  const token = await tokenObrigatorio();
  await api<void>(`/api/biblioteca/albuns/musicas/${idMusica}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  revalidatePath("/biblioteca");
  revalidatePath("/perfil/[username]/biblioteca", "page");
}

export async function salvarMusicaBibliotecaAction(idMusica: number, status: "QUERO_OUVIR" | "JA_OUVI"): Promise<void> {
  const token = await tokenObrigatorio();
  await api<void>(`/api/biblioteca/albuns/musicas/${idMusica}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ status }),
  });
  revalidatePath("/biblioteca");
  revalidatePath("/perfil/[username]/biblioteca", "page");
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
