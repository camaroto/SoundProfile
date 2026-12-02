"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import { exigirLogin, obterTokenSessao } from "@/lib/sessao";

export async function desconectarSpotifyAction() {
  await exigirLogin();
  const token = await obterTokenSessao();
  if (!token) redirect("/login");

  await api<void>("/api/spotify/desconectar", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  revalidatePath("/spotify/estatisticas");
  redirect("/spotify/estatisticas?desconectado=1");
}
