import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buscarPerfil } from "@/lib/perfis";
import { obterUsuarioLogado } from "@/lib/sessao";
import { totaisDoUsuario } from "@/lib/estatisticas";
import { lerPeriodo } from "@/lib/constantes";
import { contagens, relacaoCom } from "@/lib/seguidores";
import PalcoPerfil from "@/app/components/moldura/palco-perfil";
import ResumoMusicalGlobal from "./resumo-musical";
import { Medalha, medalhaDaPosicao, TEMA_PODIO } from "@/app/components/medalha";
import { posicoesNaComunidade } from "@/lib/estatisticas";
import BalaoPerfil, { EnfeiteFoto } from "@/app/components/moldura/balao";
import { AcoesSeguir, BotaoMensagem } from "@/app/components/social/acoes-seguir";
import { formatarNota } from "@/app/components/disco-rating/formatar";
import SecaoAvaliacaoPerfil from "@/app/components/avaliacoes-perfil";
import { formatarDataCompleta } from "@/lib/formatar-tempo";
import { SecaoAvaliacoesDoPerfil, SecaoEstatisticas, SecaoRankings, VisaoGeral } from "./secoes";
import AbasPerfil from "./abas-perfil";

type Props = {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ aba?: string; periodo?: string }>;
};

const ABAS = [
  { id: "visao", rotulo: "Visão geral" },
  { id: "avaliacoes", rotulo: "Avaliações" },
  { id: "estatisticas", rotulo: "Estatísticas" },
  { id: "rankings", rotulo: "Rankings e favoritos" },
] as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const perfil = await buscarPerfil(username);
  return perfil
    ? { title: `${perfil.nomeExibicao || perfil.username} (@${perfil.username}) | SoundProfile` }
    : {};
}

export default async function PerfilPage({ params, searchParams }: Props) {
  const { username } = await params;
  const sp = await searchParams;
  const perfil = await buscarPerfil(username);

  // UC02 2a: perfil inexistente.
  if (!perfil) notFound();

  const [logado, totais, rede, posicoes] = await Promise.all([
    obterUsuarioLogado(),
    totaisDoUsuario(perfil.idUsuario),
    contagens(perfil.idUsuario),
    posicoesNaComunidade(perfil.idUsuario).catch(() => null),
  ]);
  // Medalhas de quem está no top 3 de alguma categoria da comunidade.
  const destaques = posicoes
    ? ([
        { titulo: "Avaliador", dado: posicoes.avaliacoes },
        { titulo: "Colecionador", dado: posicoes.albuns },
        { titulo: "Curador", dado: posicoes.favoritos },
      ] as const).flatMap(({ titulo, dado }) => {
        const podio = dado.quantidade > 0 ? medalhaDaPosicao(dado.posicao) : null;
        return podio ? [{ titulo, posicao: dado.posicao, podio }] : [];
      })
    : [];
  const aba = ABAS.find((a) => a.id === sp.aba)?.id ?? "visao";
  const periodo = lerPeriodo(sp.periodo);
  const ehDono = logado?.idUsuario === perfil.idUsuario;
  const relacao = logado && !ehDono ? await relacaoCom(logado.idUsuario, perfil.idUsuario) : { seguindo: false, meSegue: false };
  const nome = perfil.nomeExibicao || perfil.username;
  const membroDesde = formatarDataCompleta(perfil.dataCadastro);

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#08070d] text-white selection:bg-violet-500/40">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-48 left-[15%] h-[500px] w-[500px] rounded-full bg-violet-700/15 blur-[140px]" />
        <div className="absolute right-[-180px] top-[650px] h-[450px] w-[450px] rounded-full bg-purple-600/10 blur-[150px]" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:60px_60px] opacity-30" />
      </div>

      <div className="relative mx-auto max-w-[1440px] px-4 pb-20 pt-6 sm:px-6 lg:px-10">
        <section className="relative isolate">
          {/* Com moldura (telas a partir de 768 px): banner e foto ficam dentro do palco da moldura */}
          {perfil.moldura && (
            <div className="hidden md:block">
              <PalcoPerfil nome={nome} banner={perfil.banner} avatar={perfil.avatar} moldura={perfil.moldura} balao={perfil.balao} enfeite={perfil.enfeite} bannerPosX={perfil.bannerPosX} bannerPosY={perfil.bannerPosY} bannerZoom={perfil.bannerZoom} />
            </div>
          )}

          {/* Banner */}
          <div className={`relative h-[250px] overflow-hidden rounded-2xl border border-white/10 sm:h-[320px] lg:h-[370px] ${perfil.moldura ? "md:hidden" : ""}`}>
            {perfil.banner ? (
              <img
                src={perfil.banner}
                alt={`Banner de ${nome}`}
                className="absolute inset-0 h-full w-full object-cover object-center"
                style={{ objectPosition: `${perfil.bannerPosX}% ${perfil.bannerPosY}%`, transform: `scale(${perfil.bannerZoom / 100})` }}
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-violet-950 via-[#171020] to-fuchsia-950" />
            )}

            <div className="absolute bottom-5 right-5 hidden items-center gap-2 rounded-lg border border-white/10 bg-black/30 px-3 py-2 backdrop-blur-xl sm:flex">
              <span className="text-xs text-white/50">PROFILE ID</span>
              <span className="font-mono text-xs text-violet-300">
                SP-{perfil.username.slice(0, 8).toUpperCase()}
              </span>
            </div>
          </div>

          <div className="relative px-4 sm:px-8">
            <div className={`relative -mt-12 flex flex-col gap-5 sm:-mt-14 ${perfil.moldura ? "md:mt-2" : ""}`}>
              <div className={`flex items-end justify-between gap-4 ${perfil.moldura ? "md:justify-end" : ""}`}>
                {/* Avatar (com moldura, nas telas largas a foto já está no palco acima) */}
                <div className={`relative h-24 w-24 shrink-0 sm:h-32 sm:w-32 ${perfil.moldura ? "md:hidden" : ""}`}>
                  <BalaoPerfil tipo={perfil.balao} className="absolute left-[78%] top-[6%] z-10 -translate-y-full" />
                  <EnfeiteFoto tipo={perfil.enfeite} />
                  <div className="absolute -inset-1 rounded-full bg-gradient-to-br from-violet-400 via-purple-600 to-fuchsia-500 opacity-80 blur-md" />
                  <div className="relative h-full w-full overflow-hidden rounded-full border border-white/20 bg-[#171020] p-1">
                    {perfil.avatar ? (
                      <img
                        src={perfil.avatar}
                        alt={`Avatar de ${nome}`}
                        className="h-full w-full rounded-full object-cover"
                      />
                    ) : (
                      <div
                        role="img"
                        aria-label={`Avatar de ${nome}`}
                        className="flex h-full w-full items-center justify-center rounded-[21px] bg-gradient-to-br from-violet-950 via-[#171020] to-fuchsia-950 text-4xl font-semibold text-violet-300"
                      >
                        {nome[0].toUpperCase()}
                      </div>
                    )}
                  </div>
                </div>

                {ehDono && (
                  <div className="flex shrink-0 flex-wrap justify-end gap-2">
                    <Link
                      href="/perfil/personalizar"
                      className="rounded-xl border border-white/15 px-4 py-3 text-sm font-medium text-white/80 transition hover:bg-white/5 hover:text-white sm:px-5"
                    >
                      Personalizar
                    </Link>
                    <Link
                      href="/perfil/editar"
                      className="rounded-xl bg-violet-500 px-4 py-3 text-sm font-semibold text-white shadow-[0_0_25px_rgba(139,92,246,0.25)] transition hover:bg-violet-400 sm:px-5"
                    >
                      Editar perfil
                    </Link>
                  </div>
                )}

                {/* Seguir e mensagem: só para quem está logado e vê o perfil de outra pessoa */}
                {!ehDono && (
                  logado ? (
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <AcoesSeguir seguindo={relacao.seguindo} meSegue={relacao.meSegue} idUsuario={perfil.idUsuario} nome={nome} />
                      <BotaoMensagem idUsuario={perfil.idUsuario} />
                    </div>
                  ) : (
                    <Link
                      href="/login"
                      className="shrink-0 rounded-xl border border-white/15 px-4 py-3 text-sm font-medium text-white/80 transition hover:bg-white/5"
                    >
                      Entre para seguir
                    </Link>
                  )
                )}
              </div>

              <div className="min-w-0 pb-1 pt-1 sm:pl-1">
                <h1 className="break-words text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
                  {nome}
                  <span className="ml-2 text-violet-400">.</span>
                </h1>
                <p className="mt-2 text-sm text-white/45">@{perfil.username}</p>

                {destaques.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-2" aria-label="Destaques na comunidade">
                    {destaques.map((d) => (
                      <li key={d.titulo} className={`inline-flex items-center gap-1.5 rounded-full border py-0.5 pl-1.5 pr-3 text-xs font-medium ${TEMA_PODIO[d.podio].chip}`}>
                        <Medalha posicao={d.podio} tamanho={20} animada={false} />
                        <span>Top {d.posicao} · {d.titulo}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <p className="mt-2 flex gap-4 text-sm text-white/55">
                  <Link href={`/perfil/${perfil.username}/rede?aba=seguidores`} className="rounded-md underline-offset-4 transition hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300">
                    <strong className="font-semibold tabular-nums text-white">{rede.seguidores}</strong> {rede.seguidores === 1 ? "seguidor" : "seguidores"}
                  </Link>
                  <Link href={`/perfil/${perfil.username}/rede?aba=seguindo`} className="rounded-md underline-offset-4 transition hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300">
                    <strong className="font-semibold tabular-nums text-white">{rede.seguindo}</strong> seguindo
                  </Link>
                </p>

                {perfil.biografia ? (
                  <p className="mt-3 max-w-2xl whitespace-pre-line text-sm leading-6 text-white/65 sm:text-base">
                    {perfil.biografia}
                  </p>
                ) : (
                  ehDono && (
                    <p className="mt-3 text-sm text-white/35">
                      Você ainda não escreveu uma biografia.{" "}
                      <Link href="/perfil/editar" className="text-violet-400 hover:text-violet-300">
                        Adicionar agora
                      </Link>
                    </p>
                  )
                )}

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-white/40">
                  {perfil.localizacao && <span>{perfil.localizacao}</span>}
                  <span>Membro desde {membroDesde}</span>
                </div>
                <ResumoMusicalGlobal username={perfil.username} mostrarArquivo={ehDono} />
                {(ehDono || perfil.bibliotecaPublica) && (
                  <Link
                    href={ehDono ? "/biblioteca" : `/perfil/${perfil.username}/biblioteca`}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg border border-violet-400/25 bg-violet-500/10 px-4 py-2.5 text-sm font-medium text-violet-200 transition hover:border-violet-300/50 hover:bg-violet-500/20"
                  >
                    <span aria-hidden="true">♫</span>
                    {ehDono ? "Minha biblioteca" : "Ver biblioteca"}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Resumo" className="mt-9 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            ["Avaliações", String(totais.avaliacoes)],
            ["Média das notas", totais.media !== null ? formatarNota(totais.media) : "–"],
            ["Álbuns avaliados", String(totais.albuns)],
            ["Favoritos", String(totais.favoritos)],
          ].map(([rotulo, valor]) => (
            <div key={rotulo} className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 backdrop-blur-xl sm:p-5">
              <p className="text-xs text-white/40">{rotulo}</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{valor}</p>
              <div className="mt-3 h-px w-8 bg-violet-400/70" />
            </div>
          ))}
        </section>

        <SecaoAvaliacaoPerfil
          idUsuario={perfil.idUsuario}
          idUsuarioAtual={logado?.idUsuario ?? null}
          nome={nome}
          ehDono={ehDono}
        />

        <AbasPerfil
          abaInicial={aba}
          visao={<VisaoGeral idUsuario={perfil.idUsuario} username={perfil.username} nome={nome} ehDono={ehDono} />}
          avaliacoes={<SecaoAvaliacoesDoPerfil idUsuario={perfil.idUsuario} username={perfil.username} nome={nome} ehDono={ehDono} periodo={periodo} />}
          estatisticas={<SecaoEstatisticas idUsuario={perfil.idUsuario} username={perfil.username} nome={nome} ehDono={ehDono} periodo={periodo} />}
          rankings={<SecaoRankings idUsuario={perfil.idUsuario} username={perfil.username} nome={nome} ehDono={ehDono} />}
        />
      </div>
    </main>
  );
}
