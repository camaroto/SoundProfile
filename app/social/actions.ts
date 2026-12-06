"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { obterUsuarioLogado } from "@/lib/sessao";
import { api } from "@/lib/api";
import { query } from "@/lib/db";
import { deixarDeSeguir, seguir, SeguirInvalidoError, listarSeguindo, relacaoCom } from "@/lib/seguidores";
import { listarMusicas, listarAlbuns } from "@/lib/catalogo";
import {
  enviarMensagem, enviarConteudoCompartilhado, enviarMusicaSpotifyCompartilhada, limparConversa, marcarComoLida, MensagemInvalidaError, obterOuCriarConversa,
} from "@/lib/mensagens";
import { marcarTodasLidas } from "@/lib/notificacoes";
import type { ResultadoEnvio } from "@/lib/mensagens-tipos";

// Toda ação confere o login no servidor (RN01) e usa SEMPRE o id da sessão como
// "eu": o formulário só informa o outro usuário, nunca quem está agindo.
async function exigirUsuario() {
  const usuario = await obterUsuarioLogado();
  if (!usuario) redirect("/login");
  return usuario;
}

function lerId(formData: FormData, campo: string): number | null {
  const n = Number(formData.get(campo));
  return Number.isInteger(n) && n > 0 && n < 2_147_483_647 ? n : null;
}

// Atualiza tudo que mostra o estado de "seguindo" (perfis, Social, menu).
function atualizarTudo() {
  revalidatePath("/", "layout");
}

export async function seguirAction(formData: FormData): Promise<void> {
  const eu = await exigirUsuario();
  const outro = lerId(formData, "idUsuario");
  if (!outro) return;
  try {
    await seguir(eu.idUsuario, outro);
  } catch (erro) {
    if (!(erro instanceof SeguirInvalidoError)) console.error("Falha ao seguir:", erro);
  }
  atualizarTudo();
}

export async function deixarDeSeguirAction(formData: FormData): Promise<void> {
  const eu = await exigirUsuario();
  const outro = lerId(formData, "idUsuario");
  if (!outro) return;
  await deixarDeSeguir(eu.idUsuario, outro);
  atualizarTudo();
}

export async function iniciarConversaAction(formData: FormData): Promise<void> {
  const eu = await exigirUsuario();
  const outro = lerId(formData, "idUsuario");
  if (!outro) return;

  let idConversa: number;
  try {
    idConversa = await obterOuCriarConversa(eu.idUsuario, outro);
  } catch (erro) {
    if (!(erro instanceof MensagemInvalidaError)) console.error("Falha ao abrir conversa:", erro);
    redirect("/social/mensagens");
  }
  redirect(`/social/mensagens/${idConversa}`);
}

// Chamada pelo chat aberto. Não faz revalidatePath de propósito: a tela de conversa
// atualiza sozinha e não precisa recarregar a cada mensagem.
export async function enviarMensagemAction(idConversa: number, texto: string, idMensagemRespondida?: number | null): Promise<ResultadoEnvio> {
  const eu = await exigirUsuario();
  if (!Number.isInteger(idConversa) || idConversa <= 0 || typeof texto !== "string") {
    return { ok: false, erro: "Mensagem inválida." };
  }
  try {
    if (idMensagemRespondida != null && (!Number.isInteger(idMensagemRespondida) || idMensagemRespondida <= 0)) return { ok: false, erro: "Resposta inválida." };
    const mensagem = await enviarMensagem(eu.idUsuario, idConversa, texto, idMensagemRespondida);
    return { ok: true, mensagem };
  } catch (erro) {
    if (erro instanceof MensagemInvalidaError) return { ok: false, erro: erro.message };
    console.error("Falha ao enviar mensagem:", erro);
    return { ok: false, erro: "Não foi possível enviar. Tente novamente." };
  }
}


export async function listarDestinatariosCompartilhamentoAction() {
  const eu = await obterUsuarioLogado();
  if (!eu) return null;
  return (await listarSeguindo(eu.idUsuario, undefined, null)).map((p) => ({
    idUsuario: p.idUsuario,
    username: p.username,
    nome: p.nomeExibicao || p.username,
    avatar: p.avatar,
  }));
}

export async function listarMusicasRecentesChatAction() {
  const eu = await exigirUsuario();
  return query<{ spotifyId: string; titulo: string; artista: string; album: string; capa: string | null }>(
    "SELECT \"spotifyId\", titulo, artista, album, capa FROM (SELECT DISTINCT ON (idfaixaexterna) idfaixaexterna AS \"spotifyId\", nomefaixa AS titulo, COALESCE(nomeartista, 'Artista desconhecido') AS artista, COALESCE(nomealbum, '') AS album, imagemcapa AS capa, datareproducao FROM reproducaomusical WHERE idusuario = $1 AND plataforma = 'spotify' AND idfaixaexterna ~ '^[A-Za-z0-9]{22}$' ORDER BY idfaixaexterna, datareproducao DESC) recentes ORDER BY datareproducao DESC LIMIT 12",
    [eu.idUsuario],
  );
}

export async function buscarConteudosCompartilhamentoAction(termo: string) {
  await exigirUsuario();
  const q = typeof termo === "string" ? termo.trim().slice(0, 70) : "";
  if (!q) return { musicas: [], albuns: [], spotify: [], artistas: [] };
  const [musicas, albuns, spotify, artistas] = await Promise.all([
    listarMusicas({ q, limite: 6 }),
    listarAlbuns({ q, limite: 6 }),
    api<Array<{ spotifyId: string; nome: string; artista: string; album: string; imagem: string }>>(`/api/spotify/search?q=${encodeURIComponent(q)}`).catch(() => []),
    query<{ id: number; titulo: string; artista: string; capa: string | null; slug: string }>("SELECT idartista AS id, nome AS titulo, nome AS artista, imagem AS capa, slug FROM artista WHERE nome ILIKE $1 ORDER BY nome LIMIT 6", [`%${q}%`]),
  ]);
  return {
    musicas: musicas.itens.map((m) => ({ id: m.idMusica, titulo: m.titulo, artista: m.artista, capa: m.capa, slug: m.slug })),
    albuns: albuns.itens.map((a) => ({ id: a.idAlbum, titulo: a.titulo, artista: a.artista, capa: a.capa, slug: a.slug })),
    spotify: spotify.map((m) => ({ spotifyId: m.spotifyId, titulo: m.nome, artista: m.artista, album: m.album, capa: m.imagem })),
    artistas,
  };
}

export async function enviarConteudoConversaAction(
  idConversa: number,
  tipo: "musica" | "album" | "artista",
  idItem: number,
): Promise<ResultadoEnvio> {
  const eu = await exigirUsuario();
  if (!Number.isInteger(idConversa) || idConversa <= 0 || !["musica", "album", "artista"].includes(tipo)) {
    return { ok: false, erro: "Conteúdo inválido." };
  }
  try {
    const mensagem = await enviarConteudoCompartilhado(eu.idUsuario, idConversa, tipo, idItem);
    return { ok: true, mensagem };
  } catch (erro) {
    if (erro instanceof MensagemInvalidaError) return { ok: false, erro: erro.message };
    console.error("Falha ao compartilhar conteúdo:", erro);
    return { ok: false, erro: "Não foi possível compartilhar. Tente novamente." };
  }
}


export async function enviarMusicaSpotifyConversaAction(
  idConversa: number,
  spotifyId: string,
  titulo: string,
  artista: string,
  capa: string | null,
): Promise<ResultadoEnvio> {
  const eu = await exigirUsuario();
  if (!Number.isInteger(idConversa) || idConversa <= 0) return { ok: false, erro: "Conversa inválida." };
  try {
    const mensagem = await enviarMusicaSpotifyCompartilhada(eu.idUsuario, idConversa, spotifyId, titulo, artista, capa);
    return { ok: true, mensagem };
  } catch (erro) {
    if (erro instanceof MensagemInvalidaError) return { ok: false, erro: erro.message };
    console.error("Falha ao enviar música do Spotify:", erro);
    return { ok: false, erro: "Não foi possível enviar. Tente novamente." };
  }
}

export async function compartilharConteudoAction(
  tipo: "musica" | "album" | "artista",
  idItem: number,
  idDestinatario: number,
): Promise<{ ok: true; url: string } | { ok: false; erro: string }> {
  const eu = await exigirUsuario();
  if (!["musica", "album", "artista"].includes(tipo) || !Number.isInteger(idItem) || idItem <= 0 || !Number.isInteger(idDestinatario) || idDestinatario <= 0) {
    return { ok: false, erro: "Compartilhamento inválido." };
  }
  try {
    const relacao = await relacaoCom(eu.idUsuario, idDestinatario);
    if (!relacao.seguindo) return { ok: false, erro: "Você só pode compartilhar com pessoas que segue." };
    const idConversa = await obterOuCriarConversa(eu.idUsuario, idDestinatario);
    await enviarConteudoCompartilhado(eu.idUsuario, idConversa, tipo, idItem);
    return { ok: true, url: `/social/mensagens/${idConversa}` };
  } catch (erro) {
    if (erro instanceof MensagemInvalidaError) return { ok: false, erro: erro.message };
    console.error("Falha ao compartilhar conteúdo:", erro);
    return { ok: false, erro: "Não foi possível compartilhar. Tente novamente." };
  }
}


export async function compartilharMusicaSpotifyAction(
  spotifyId: string,
  titulo: string,
  artista: string,
  capa: string | null,
  idDestinatario: number,
): Promise<{ ok: true; url: string } | { ok: false; erro: string }> {
  const eu = await exigirUsuario();
  if (typeof spotifyId !== "string" || !/^[A-Za-z0-9]{22}$/.test(spotifyId) || !Number.isInteger(idDestinatario) || idDestinatario <= 0) {
    return { ok: false, erro: "Compartilhamento inválido." };
  }
  try {
    const relacao = await relacaoCom(eu.idUsuario, idDestinatario);
    if (!relacao.seguindo) return { ok: false, erro: "Você só pode compartilhar com pessoas que segue." };
    const idConversa = await obterOuCriarConversa(eu.idUsuario, idDestinatario);
    await enviarMusicaSpotifyCompartilhada(eu.idUsuario, idConversa, spotifyId, titulo, artista, capa);
    return { ok: true, url: `/social/mensagens/${idConversa}` };
  } catch (erro) {
    if (erro instanceof MensagemInvalidaError) return { ok: false, erro: erro.message };
    console.error("Falha ao compartilhar música do Spotify:", erro);
    return { ok: false, erro: "Não foi possível compartilhar. Tente novamente." };
  }
}

export async function marcarLidaAction(idConversa: number): Promise<void> {
  const eu = await exigirUsuario();
  if (!Number.isInteger(idConversa) || idConversa <= 0) return;
  await marcarComoLida(eu.idUsuario, idConversa);
}

export async function limparConversaAction(formData: FormData): Promise<void> {
  const eu = await exigirUsuario();
  const idConversa = lerId(formData, "idConversa");
  if (!idConversa) return;
  await limparConversa(eu.idUsuario, idConversa);
  redirect("/social/mensagens");
}

export async function marcarNotificacoesLidasAction(): Promise<void> {
  const eu = await exigirUsuario();
  await marcarTodasLidas(eu.idUsuario);
  revalidatePath("/social/notificacoes");
}

    ORDER BY idfaixaexterna, datareproducao DESC
    LIMIT 12
  `, [eu.idUsuario]);
}

export async function buscarConteudosCompartilhamentoAction(termo: string) {
  await exigirUsuario();
  const q = typeof termo === "string" ? termo.trim().slice(0, 70) : "";
  if (!q) return { musicas: [], albuns: [], spotify: [] };
  const [musicas, albuns, spotify] = await Promise.all([
    listarMusicas({ q, limite: 6 }),
    listarAlbuns({ q, limite: 6 }),
    api<Array<{ spotifyId: string; nome: string; artista: string; album: string; imagem: string }>>(`/api/spotify/search?q=${encodeURIComponent(q)}`).catch(() => []),
  ]);
  return {
    musicas: musicas.itens.map((m) => ({ id: m.idMusica, titulo: m.titulo, artista: m.artista, capa: m.capa, slug: m.slug })),
    albuns: albuns.itens.map((a) => ({ id: a.idAlbum, titulo: a.titulo, artista: a.artista, capa: a.capa, slug: a.slug })),
    spotify: spotify.map((m) => ({ spotifyId: m.spotifyId, titulo: m.nome, artista: m.artista, album: m.album, capa: m.imagem })),
  };
}

export async function enviarConteudoConversaAction(
  idConversa: number,
  tipo: "musica" | "album",
  idItem: number,
): Promise<ResultadoEnvio> {
  const eu = await exigirUsuario();
  if (!Number.isInteger(idConversa) || idConversa <= 0 || !["musica", "album"].includes(tipo)) {
    return { ok: false, erro: "Conteúdo inválido." };
  }
  try {
    const mensagem = await enviarConteudoCompartilhado(eu.idUsuario, idConversa, tipo, idItem);
    return { ok: true, mensagem };
  } catch (erro) {
    if (erro instanceof MensagemInvalidaError) return { ok: false, erro: erro.message };
    console.error("Falha ao compartilhar conteúdo:", erro);
    return { ok: false, erro: "Não foi possível compartilhar. Tente novamente." };
  }
}


export async function enviarMusicaSpotifyConversaAction(
  idConversa: number,
  spotifyId: string,
  titulo: string,
  artista: string,
  capa: string | null,
): Promise<ResultadoEnvio> {
  const eu = await exigirUsuario();
  if (!Number.isInteger(idConversa) || idConversa <= 0) return { ok: false, erro: "Conversa inválida." };
  try {
    const mensagem = await enviarMusicaSpotifyCompartilhada(eu.idUsuario, idConversa, spotifyId, titulo, artista, capa);
    return { ok: true, mensagem };
  } catch (erro) {
    if (erro instanceof MensagemInvalidaError) return { ok: false, erro: erro.message };
    console.error("Falha ao enviar música do Spotify:", erro);
    return { ok: false, erro: "Não foi possível enviar. Tente novamente." };
  }
}

export async function compartilharConteudoAction(
  tipo: "musica" | "album",
  idItem: number,
  idDestinatario: number,
): Promise<{ ok: true; url: string } | { ok: false; erro: string }> {
  const eu = await exigirUsuario();
  if (!["musica", "album"].includes(tipo) || !Number.isInteger(idItem) || idItem <= 0 || !Number.isInteger(idDestinatario) || idDestinatario <= 0) {
    return { ok: false, erro: "Compartilhamento inválido." };
  }
  try {
    const relacao = await relacaoCom(eu.idUsuario, idDestinatario);
    if (!relacao.seguindo) return { ok: false, erro: "Você só pode compartilhar com pessoas que segue." };
    const idConversa = await obterOuCriarConversa(eu.idUsuario, idDestinatario);
    await enviarConteudoCompartilhado(eu.idUsuario, idConversa, tipo, idItem);
    return { ok: true, url: `/social/mensagens/${idConversa}` };
  } catch (erro) {
    if (erro instanceof MensagemInvalidaError) return { ok: false, erro: erro.message };
    console.error("Falha ao compartilhar conteúdo:", erro);
    return { ok: false, erro: "Não foi possível compartilhar. Tente novamente." };
  }
}


export async function compartilharMusicaSpotifyAction(
  spotifyId: string,
  titulo: string,
  artista: string,
  capa: string | null,
  idDestinatario: number,
): Promise<{ ok: true; url: string } | { ok: false; erro: string }> {
  const eu = await exigirUsuario();
  if (typeof spotifyId !== "string" || !/^[A-Za-z0-9]{22}$/.test(spotifyId) || !Number.isInteger(idDestinatario) || idDestinatario <= 0) {
    return { ok: false, erro: "Compartilhamento inválido." };
  }
  try {
    const relacao = await relacaoCom(eu.idUsuario, idDestinatario);
    if (!relacao.seguindo) return { ok: false, erro: "Você só pode compartilhar com pessoas que segue." };
    const idConversa = await obterOuCriarConversa(eu.idUsuario, idDestinatario);
    await enviarMusicaSpotifyCompartilhada(eu.idUsuario, idConversa, spotifyId, titulo, artista, capa);
    return { ok: true, url: `/social/mensagens/${idConversa}` };
  } catch (erro) {
    if (erro instanceof MensagemInvalidaError) return { ok: false, erro: erro.message };
    console.error("Falha ao compartilhar música do Spotify:", erro);
    return { ok: false, erro: "Não foi possível compartilhar. Tente novamente." };
  }
}

export async function marcarLidaAction(idConversa: number): Promise<void> {
  const eu = await exigirUsuario();
  if (!Number.isInteger(idConversa) || idConversa <= 0) return;
  await marcarComoLida(eu.idUsuario, idConversa);
}

export async function limparConversaAction(formData: FormData): Promise<void> {
  const eu = await exigirUsuario();
  const idConversa = lerId(formData, "idConversa");
  if (!idConversa) return;
  await limparConversa(eu.idUsuario, idConversa);
  redirect("/social/mensagens");
}

export async function marcarNotificacoesLidasAction(): Promise<void> {
  const eu = await exigirUsuario();
  await marcarTodasLidas(eu.idUsuario);
  revalidatePath("/social/notificacoes");
}
