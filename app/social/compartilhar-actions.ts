"use server";

import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { buscarAlbum, buscarArtista, buscarMusica } from "@/lib/catalogo";
import { obterUsuarioLogado } from "@/lib/sessao";
import { enviarMensagem, obterOuCriarConversa } from "@/lib/mensagens";

type TipoCompartilhavel = "album" | "artista" | "musica";

export async function compartilharItemAction(formData: FormData): Promise<void> {
  const eu = await obterUsuarioLogado();
  if (!eu) redirect("/login");

  const tipo = String(formData.get("tipo") ?? "") as TipoCompartilhavel;
  const slug = String(formData.get("slug") ?? "").trim();
  const destinatario = Number(formData.get("idDestinatario"));
  if (!["album", "artista", "musica"].includes(tipo) ||
      !/^[a-z0-9-]{1,160}$/.test(slug) ||
      !Number.isSafeInteger(destinatario) || destinatario <= 0 || destinatario === eu.idUsuario) {
    redirect("/social/mensagens");
  }

  // O destinatário precisa seguir quem está compartilhando.
  const segue = await query(
    "SELECT 1 FROM Seguidor WHERE idSeguidor = $1 AND idSeguido = $2",
    [destinatario, eu.idUsuario],
  );
  if (segue.length === 0) redirect("/social/mensagens");

  let titulo: string;
  let subtitulo: string;
  let caminho: string;

  if (tipo === "album") {
    const item = await buscarAlbum(slug);
    if (!item) redirect("/social/mensagens");
    titulo = item.titulo;
    subtitulo = item.artista;
    caminho = `/album/${item.slug}`;
  } else if (tipo === "artista") {
    const item = await buscarArtista(slug);
    if (!item) redirect("/social/mensagens");
    titulo = item.nome;
    subtitulo = "Artista";
    caminho = `/artista/${item.slug}`;
  } else {
    const item = await buscarMusica(slug);
    if (!item) redirect("/social/mensagens");
    titulo = item.titulo;
    subtitulo = item.artista;
    caminho = `/musica/${item.slug}`;
  }

  const idConversa = await obterOuCriarConversa(eu.idUsuario, destinatario);
  await enviarMensagem(eu.idUsuario, idConversa, `🎵 ${titulo} — ${subtitulo}\n${caminho}`);
  redirect(`/social/mensagens/${idConversa}`);
}
