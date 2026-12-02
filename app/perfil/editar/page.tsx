import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buscarPerfil } from "@/lib/perfis";
import { exigirLogin } from "@/lib/sessao";
import AbasPerfil from "./abas";
import FormularioPerfil from "./formulario-perfil";

export const metadata: Metadata = {
  title: "Editar perfil | SoundProfile",
};

export default async function EditarPerfilPage({ searchParams }: { searchParams: Promise<{ spotify?: string }> }) {
  const parametros = await searchParams;
  const usuario = await exigirLogin(); // RN01
  const perfil = await buscarPerfil(usuario.username);
  if (!perfil) notFound();

  return (
    <main className="min-h-screen bg-[#08070d] text-white">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight">Editar perfil</h1>
        <p className="mt-2 text-sm text-white/50">Seus dados pessoais: como o seu nome, a sua localização e a sua bio aparecem.</p>

        <AbasPerfil ativa="perfil" />
        {parametros.spotify === "spotify_conectado" && <p role="status" className="mt-5 rounded-xl border border-[#1ed760]/25 bg-[#1ed760]/10 p-3 text-sm text-[#8cf0ad]">Spotify conectado com sucesso! Suas estatísticas já estão disponíveis.</p>}
        {parametros.spotify && parametros.spotify !== "spotify_conectado" && <p role="alert" className="mt-5 rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-200">Não foi possível conectar o Spotify. Tente novamente.</p>}

        <section className="mt-6 rounded-2xl border border-[#1ed760]/20 bg-[#1ed760]/[0.06] p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold text-white">Estatísticas do Spotify</h2>
              <p className="mt-1 text-sm text-white/55">Conecte sua conta para consultar seus artistas e músicas mais ouvidos.</p>
            </div>
            <Link href="/api/spotify/conectar" className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#1ed760] px-5 py-3 text-sm font-semibold text-black transition hover:bg-[#1fdf64] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
              Conectar Spotify
            </Link>
            <Link href="/perfil/estatisticas-musicais" className="text-center text-sm font-medium text-[#1ed760] hover:underline">Ver estatísticas</Link>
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
