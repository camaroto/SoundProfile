"use server";

import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { buscarAlbum } from "@/lib/catalogo";
import { obterUsuarioLogado } from "@/lib/sessao";
import { enviarMensagem, obterOuCriarConversa } from "@/lib/mensagens";

export async function compartilharAlbumAction(formData: FormData): Promise<void> {
  const eu = await obterUsuarioLogado();
  if (!eu) redirect("/login");

  const slug = String(formData.get("slug") ?? "").trim();
  const destinatario = Number(formData.get("idDestinatario"));
  if (!/^[a-z0-9-]{1,160}$/.test(slug) || !Number.isSafeInteger(destinatario) || destinatario <= 0 || destinatario === eu.idUsuario) {
    redirect("/social/mensagens");
  }

  // Só permite compartilhar com quem segue a conta que está enviando.
  const segue = await query(
    "SELECT 1 FROM Seguidor WHERE idSeguidor = $1 AND idSeguido = $2",
    [destinatario, eu.idUsuario],
  );
  if (segue.length === 0) redirect("/social/mensagens");

  const album = await buscarAlbum(slug);
  if (!album) redirect("/social/mensagens");

  const idConversa = await obterOuCriarConversa(eu.idUsuario, destinatario);
  await enviarMensagem(
    eu.idUsuario,
    idConversa,
    `🎵 ${album.titulo} — ${album.artista}\n/album/${album.slug}`,
  );

  redirect(`/social/mensagens/${idConversa}`);
}
