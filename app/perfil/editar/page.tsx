import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buscarPerfil } from "@/lib/perfis";
import { api } from "@/lib/api";
import { exigirLogin, obterTokenSessao } from "@/lib/sessao";
import type { StatusSpotify } from "@/lib/spotify-status";
import AbasPerfil from "./abas";
import FormularioPerfil from "./formulario-perfil";

export const metadata: Metadata = {
  title: "Editar perfil | SoundProfile",
};

export default async function EditarPerfilPage({ searchParams }: { searchParams: Promise<{ spotify?: string; deezer?: string; soundcloud?: string; erro_plataforma?: string }> }) {
  const parametros = await searchParams;
  const usuario = await exigirLogin(); // RN01
  const perfil = await buscarPerfil(usuario.username);
  if (!perfil) notFound();

  const token = await obterTokenSessao();
  const spotify: StatusSpotify | null = token
    ? await api<StatusSpotify>("/api/spotify/conectar/status", { headers: { Authorization: `Bearer ${token}` } }).catch(() => null)
    : null;
  const ultimaSincronizacao = spotify?.ultimaSincronizacao
    ? new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(spotify.ultimaSincronizacao))
    : null;

  return (
    <main className="min-h-screen bg-[#08070d] text-white">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight">Editar perfil</h1>
        <p className="mt-2 text-sm text-white/50">Seus dados pessoais: como o seu nome, a sua localização e a sua bio aparecem.</p>

        <AbasPerfil ativa="perfil" />
        {parametros.spotify === "spotify_conectado" && <p role="status" className="mt-5 rounded-xl border border-[#1ed760]/25 bg-[#1ed760]/10 p-3 text-sm text-[#8cf0ad]">Spotify conectado com sucesso! Suas estatísticas já estão disponíveis.</p>}
        {parametros.spotify && parametros.spotify !== "spotify_conectado" && <p role="alert" className="mt-5 rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-200">Não foi possível conectar o Spotify. Tente novamente.</p>}

        {parametros.deezer === "deezer_conectado" && <p role="status" className="mt-3 rounded-xl border border-orange-400/20 bg-orange-400/10 p-3 text-sm text-orange-200">Deezer conectado! O histórico será reunido às suas estatísticas musicais.</p>}
        {parametros.soundcloud === "soundcloud_conectado" && <p role="status" className="mt-3 rounded-xl border border-sky-400/20 bg-sky-400/10 p-3 text-sm text-sky-200">SoundCloud conectado! A API permite consultar até 25 faixas recentes, mas não fornece horário individual nem repetições; por isso elas não entram nos totais.</p>}
        {(parametros.deezer && parametros.deezer !== "deezer_conectado" || parametros.soundcloud && parametros.soundcloud !== "soundcloud_conectado" || parametros.erro_plataforma) && <p role="alert" className="mt-3 rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-200">Não foi possível conectar a plataforma. Confira as credenciais e tente novamente.</p>}

        <section className="mt-6 rounded-2xl border border-[#1ed760]/20 bg-[#1ed760]/[0.06] p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold text-white">Estatísticas do Spotify</h2>
              <p className="mt-1 text-sm text-white/55">Conecte sua conta para consultar seus artistas e músicas mais ouvidos.</p>
              {spotify?.conectado && !spotify.precisaReconectar && (
                <p className="mt-2 text-xs text-[#8cf0ad]">
                  Conectado{spotify.nome ? ` como ${spotify.nome}` : ""}
                  {ultimaSincronizacao ? ` · última sincronização em ${ultimaSincronizacao}` : ""}
                  {spotify.statusSincronizacao === "falhou" && spotify.erroSincronizacao ? ` · ${spotify.erroSincronizacao}` : ""}
                </p>
              )}
              {spotify?.conectado && spotify.precisaReconectar && (
                <p role="alert" className="mt-2 text-xs text-amber-200">
                  {spotify.erroSincronizacao ?? "Reconecte sua conta para continuar acompanhando o que você ouve."}
                </p>
              )}
            </div>
            <Link href="/api/spotify/conectar" className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#1ed760] px-5 py-3 text-sm font-semibold text-black transition hover:bg-[#1fdf64] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
              {spotify?.conectado ? "Reconectar Spotify" : "Conectar Spotify"}
            </Link>
            <Link href="/perfil/estatisticas-musicais" className="text-center text-sm font-medium text-[#1ed760] hover:underline">Ver estatísticas</Link>
          </div>
        </section>

        <section className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-orange-400/20 bg-orange-400/[0.05] p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-semibold">Deezer</h2>
              <span className="rounded-full border border-amber-300/20 bg-amber-300/10 px-2.5 py-1 text-[11px] font-medium text-amber-200">Aguardando liberação</span>
            </div>
            <p className="mt-2 text-sm leading-6 text-white/50">A API possui suporte a histórico de reprodução, mas o portal está bloqueando a criação de novos aplicativos. Assim que a Deezer liberar novos cadastros, retomaremos a conexão OAuth.</p>
            <p className="mt-4 text-xs text-white/35">Integração temporariamente indisponível para novas contas.</p>
          </div>
          <div className="rounded-2xl border border-sky-400/20 bg-sky-400/[0.05] p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-semibold">SoundCloud</h2>
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-white/45">Em espera</span>
            </div>
            <p className="mt-2 text-sm leading-6 text-white/50">A criação de aplicativos exige uma assinatura Artist Pro e a API não oferece os dados de reprodução necessários para nossas estatísticas. Não vale a pena cobrar esse custo dos usuários.</p>
            <p className="mt-4 text-xs text-white/35">Vamos retomar somente se a API oferecer dados úteis sem esse custo.</p>
          </div>
        </section>

        <p className="mt-6 rounded-xl border border-violet-400/20 bg-violet-500/[0.07] p-4 text-sm leading-6 text-white/70">
          Foto de perfil, banner, moldura e balão de fala ficam na aba{" "}
          <Link href="/perfil/personalizar" className="font-semibold text-violet-300 hover:underline">Personalização</Link>.
        </p>

        <FormularioPerfil
          username={perfil.username}
          inicial={{
            nomeExibicao: perfil.nomeExibicao ?? "",
            localizacao: perfil.localizacao ?? "",
            biografia: perfil.biografia,
          }}
        />
      </div>
    </main>
  );
}
