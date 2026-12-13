import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buscarPerfil } from "@/lib/perfis";
import { obterUsuarioLogado } from "@/lib/sessao";
import { contagens, listarRede, type Pessoa } from "@/lib/seguidores";
import Avatar from "@/app/components/social/avatar";
import { AcoesSeguir, BotaoMensagem } from "@/app/components/social/acoes-seguir";
import { IconeBusca } from "@/app/components/social/icones";
import { EstadoVazio } from "@/app/components/ui";

type Props = {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ aba?: string; q?: string }>;
};

const ABAS = ["seguidores", "seguindo"] as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const perfil = await buscarPerfil(username);
  return perfil ? { title: `Seguidores de ${perfil.nomeExibicao || perfil.username} | SoundProfile` } : {};
}

function Linha({ p, quemVe }: { p: Pessoa; quemVe: number | null }) {
  const nome = p.nomeExibicao || p.username;
  const ehEu = quemVe === p.idUsuario;
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3 sm:flex-nowrap">
      <Link href={`/perfil/${p.username}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">
        <Avatar src={p.avatar} nome={nome} className="h-11 w-11" />
        <span className="min-w-0">
          <span className="block truncate font-medium">
            {nome}
            {ehEu && <span className="ml-2 rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[11px] font-normal text-white/55">você</span>}
          </span>
          <span className="block truncate text-sm text-white/40">@{p.username}</span>
        </span>
      </Link>
      {quemVe !== null && !ehEu && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <AcoesSeguir seguindo={p.seguindo} meSegue={p.meSegue} idUsuario={p.idUsuario} nome={nome} />
          <BotaoMensagem idUsuario={p.idUsuario} compacto />
        </div>
      )}
    </li>
  );
}

export default async function RedeDoPerfilPage({ params, searchParams }: Props) {
  const { username } = await params;
  const sp = await searchParams;
  const perfil = await buscarPerfil(username);
  if (!perfil) notFound();

  const aba = ABAS.find((a) => a === sp.aba) ?? "seguidores";
  const q = (sp.q ?? "").trim().slice(0, 60);
  const logado = await obterUsuarioLogado();
  const quemVe = logado?.idUsuario ?? null;
  const nome = perfil.nomeExibicao || perfil.username;

  const [rede, pessoas] = await Promise.all([
    contagens(perfil.idUsuario),
    listarRede(perfil.idUsuario, aba, quemVe, q),
  ]);
  const rotulos = { seguidores: `Seguidores (${rede.seguidores})`, seguindo: `Seguindo (${rede.seguindo})` };
  const base = `/perfil/${perfil.username}/rede`;

  return (
    <main className="min-h-screen bg-[#08070d] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link href={`/perfil/${perfil.username}`} className="text-sm text-violet-300 hover:text-violet-200">← Voltar ao perfil</Link>

        <header className="mt-6 flex items-center gap-4">
          <Avatar src={perfil.avatar} nome={nome} className="h-14 w-14" />
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold tracking-tight">{nome}</h1>
            <p className="truncate text-sm text-white/45">@{perfil.username}</p>
          </div>
        </header>

        <nav aria-label="Rede do perfil" className="mb-5 mt-6 flex flex-wrap gap-2">
          {ABAS.map((a) => (
            <Link
              key={a}
              href={`${base}?aba=${a}`}
              aria-current={aba === a ? "page" : undefined}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${aba === a ? "bg-violet-500/20 text-white" : "text-white/55 hover:bg-white/5 hover:text-white"}`}
            >
              {rotulos[a]}
            </Link>
          ))}
        </nav>

        <form role="search" className="mb-5 flex max-w-xl gap-2">
          <input type="hidden" name="aba" value={aba} />
          <label htmlFor="busca-rede" className="sr-only">Buscar pessoas</label>
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-white/10 bg-neutral-800 px-3 focus-within:border-purple-500 focus-within:ring-2 focus-within:ring-purple-500/30">
            <IconeBusca className="h-4 w-4 shrink-0 text-white/40" />
            <input id="busca-rede" name="q" type="search" defaultValue={q} placeholder="Buscar por nome ou @usuário" className="w-full min-w-0 bg-transparent py-3 text-white outline-none placeholder:text-neutral-500" />
          </div>
          <button type="submit" className="rounded-lg bg-violet-600 px-5 text-sm font-semibold transition hover:bg-violet-500">Buscar</button>
        </form>

        {pessoas.length === 0 ? (
          <EstadoVazio
            titulo={q ? "Ninguém encontrado" : aba === "seguidores" ? "Ainda não há seguidores" : `${nome} ainda não segue ninguém`}
            texto={q ? "Tente outro nome ou nome de usuário." : aba === "seguidores" ? "Quando alguém começar a seguir este perfil, aparece aqui." : "As pessoas que este perfil seguir aparecem aqui."}
          />
        ) : (
          <ul className="space-y-2">{pessoas.map((p) => <Linha key={p.idUsuario} p={p} quemVe={quemVe} />)}</ul>
        )}
      </div>
    </main>
  );
}
