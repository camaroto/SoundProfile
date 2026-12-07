import Link from "next/link";
import { DiscoRating } from "@/app/components/disco-rating";
import { formatarNota } from "@/app/components/disco-rating/formatar";
import { BarrasHorizontais, GraficoBarras } from "@/app/components/graficos";
import { Capa, card, EstadoVazio, formatarData, linkItem, TituloSecao } from "@/app/components/ui";
import { avaliacoesDoUsuario, favoritosDoUsuario, type AvaliacaoDoUsuario, type ItemRef } from "@/lib/avaliacoes";
import { estatisticasDoUsuario, posicoesNaComunidade } from "@/lib/estatisticas";
import { PERIODOS, ROTULO, ROTULO_PLURAL, TIPOS, type Periodo } from "@/lib/constantes";

type Base = { idUsuario: number; username: string; nome: string; ehDono: boolean };

export function SeletorPeriodo({ username, aba, periodo }: { username: string; aba: string; periodo: Periodo }) {
  return (
    <nav aria-label="Período" className="mb-6 flex flex-wrap gap-2">
      {PERIODOS.map((p) => (
        <Link
          key={p.valor}
          href={`/perfil/${username}?aba=${aba}&periodo=${p.valor}`}
          aria-current={periodo === p.valor ? "true" : undefined}
          className={`rounded-full border px-4 py-1.5 text-sm transition ${
            periodo === p.valor ? "border-violet-400/50 bg-violet-500/20 text-white" : "border-white/10 text-white/55 hover:border-violet-400/30 hover:text-white"
          }`}
        >
          {p.rotulo}
        </Link>
      ))}
    </nav>
  );
}

function LinhaAvaliacao({ av }: { av: AvaliacaoDoUsuario }) {
  return (
    <li className={`${card} flex gap-4 p-4`}>
      <Link href={linkItem(av.tipo, av.slug)} className="shrink-0">
        <Capa src={av.imagem} nome={av.titulo} alt={`Capa de ${av.titulo}`} className={`h-16 w-16 ${av.tipo === "artista" ? "rounded-full" : "rounded-lg"}`} />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <Link href={linkItem(av.tipo, av.slug)} className="min-w-0 truncate font-medium hover:text-violet-300">{av.titulo}</Link>
          <DiscoRating nota={av.nota} tamanho={16} />
        </div>
        <p className="text-xs text-white/40">
          {ROTULO[av.tipo]}{av.artista && av.tipo !== "artista" ? `, ${av.artista}` : ""} · {formatarData(av.data)}
        </p>
        {av.comentario && <p className="mt-2 line-clamp-3 whitespace-pre-line text-sm leading-6 text-white/65">{av.comentario}</p>}
      </div>
    </li>
  );
}

function GradeItens({ itens }: { itens: ItemRef[] }) {
  return (
    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
      {itens.map((i) => (
        <li key={`${i.tipo}-${i.slug}`}>
          <Link href={linkItem(i.tipo, i.slug)} className="group block">
            <Capa src={i.imagem} nome={i.titulo} alt={`Capa de ${i.titulo}`} className={`aspect-square w-full ${i.tipo === "artista" ? "rounded-full" : "rounded-xl"}`} />
            <p className="mt-2 truncate text-xs font-medium group-hover:text-violet-300">{i.titulo}</p>
            <p className="truncate text-[11px] text-white/35">{ROTULO[i.tipo]}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export async function VisaoGeral({ idUsuario, username, nome, ehDono }: Base) {
  const [recentes, favoritos, stats, posicoes] = await Promise.all([
    avaliacoesDoUsuario(idUsuario, "tudo", { limite: 3 }),
    favoritosDoUsuario(idUsuario, 6),
    estatisticasDoUsuario(idUsuario, "tudo"),
    posicoesNaComunidade(idUsuario),
  ]);
  const vazio = recentes.length === 0 && favoritos.length === 0;

  return (
    <div className="space-y-10">
      {posicoes && (posicoes.avaliacoes.quantidade > 0 || posicoes.albuns.quantidade > 0 || posicoes.favoritos.quantidade > 0) && (
        <section>
          <TituloSecao titulo="Sua posição na comunidade" descricao="Veja como você se destaca entre os membros do SoundProfile." />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {([
              { id: "avaliacoes", titulo: "Avaliador", dado: posicoes.avaliacoes, unidade: "avaliações", icone: "✦" },
              { id: "albuns", titulo: "Colecionador", dado: posicoes.albuns, unidade: "álbuns na biblioteca", icone: "▣" },
              { id: "favoritos", titulo: "Curador", dado: posicoes.favoritos, unidade: "favoritos", icone: "♡" },
            ] as const).filter((item) => item.dado.quantidade > 0).map((item) => {
              const percentual = Math.max(1, Math.ceil((item.dado.posicao / posicoes.totalUsuarios) * 100));
              return (
                <article key={item.id} className="relative overflow-hidden rounded-2xl border border-violet-400/20 bg-gradient-to-br from-violet-500/[.12] to-fuchsia-500/[.035] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium uppercase tracking-[.14em] text-white/50">{item.titulo}</p>
                    <span aria-hidden="true" className="text-lg text-violet-300">{item.icone}</span>
                  </div>
                  <p className="mt-3 text-2xl font-bold tracking-tight text-white">
                    {percentual <= 50 ? `Top ${percentual}%` : `#${item.dado.posicao}`}
                  </p>
                  <p className="mt-1 text-xs text-white/45">{item.dado.quantidade.toLocaleString("pt-BR")} {item.unidade}</p>
                  <div className="mt-3 flex items-center justify-between border-t border-white/[.08] pt-2 text-[11px] text-white/35">
                    <span>Entre membros ativos</span>
                    <span className="tabular-nums">#{item.dado.posicao} / {posicoes.totalUsuarios}</span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
      {vazio && (
        <EstadoVazio
          titulo="Nada por aqui ainda"
          texto={ehDono ? "Quando você avaliar álbuns, artistas e músicas ou favoritar itens, eles aparecem aqui." : `${nome} ainda não avaliou nem favoritou nada.`}
          acao={ehDono ? { href: "/musica", rotulo: "Explorar músicas" } : undefined}
        />
      )}

      {recentes.length > 0 && (
        <section>
          <TituloSecao titulo="Avaliações recentes" acao={{ href: `/perfil/${username}?aba=avaliacoes`, rotulo: "Ver todas" }} />
          <ul className="space-y-3">{recentes.map((a) => <LinhaAvaliacao key={a.idAvaliacao} av={a} />)}</ul>
        </section>
      )}

      {favoritos.length > 0 && (
        <section>
          <TituloSecao titulo="Favoritos" acao={{ href: `/perfil/${username}?aba=rankings`, rotulo: "Ver todos" }} />
          <GradeItens itens={favoritos} />
        </section>
      )}

      {stats.generos.length > 0 && (
        <section>
          <TituloSecao titulo="Gêneros mais avaliados" />
          <div className={`${card} p-3 sm:p-4`}>
            <BarrasHorizontais titulo="Gêneros mais avaliados" dados={stats.generos.map((g) => ({ rotulo: g.nome, valor: g.total }))} />
          </div>
        </section>
      )}

      {ehDono && (
        <section className={`${card} p-3 sm:p-4`}>
          <h2 className="font-semibold">Mais ouvidos no Spotify</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/50">
            Seus artistas, álbuns e músicas mais escutados aparecem aqui quando a conexão com o Spotify estiver disponível. Essa integração ainda não foi implementada.
          </p>
        </section>
      )}
    </div>
  );
}

export async function SecaoAvaliacoesDoPerfil({ idUsuario, username, nome, ehDono, periodo }: Base & { periodo: Periodo }) {
  const avaliacoes = await avaliacoesDoUsuario(idUsuario, periodo);
  return (
    <section>
      <TituloSecao titulo={ehDono ? "Minhas avaliações" : "Avaliações"} descricao={`${avaliacoes.length} no período`} />
      <SeletorPeriodo username={username} aba="avaliacoes" periodo={periodo} />
      {avaliacoes.length === 0 ? (
        <EstadoVazio
          titulo="Nenhuma avaliação neste período"
          texto={ehDono ? "Avalie álbuns, artistas e músicas para vê-los aqui." : `${nome} não avaliou nada neste período.`}
          acao={ehDono ? { href: "/musica", rotulo: "Explorar músicas" } : undefined}
        />
      ) : (
        <ul className="space-y-3">{avaliacoes.map((a) => <LinhaAvaliacao key={a.idAvaliacao} av={a} />)}</ul>
      )}
    </section>
  );
}

export async function SecaoEstatisticas({ idUsuario, username, periodo }: Base & { periodo: Periodo }) {
  const e = await estatisticasDoUsuario(idUsuario, periodo);
  const rotuloPeriodo = PERIODOS.find((p) => p.valor === periodo)!.rotulo.toLowerCase();

  return (
    <section>
      <TituloSecao titulo="Estatísticas" descricao="Calculadas a partir das avaliações feitas no SoundProfile." />
      <SeletorPeriodo username={username} aba="estatisticas" periodo={periodo} />

      {e.total === 0 ? (
        <EstadoVazio titulo="Sem avaliações neste período" texto="Os gráficos aparecem quando houver avaliações para mostrar." />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              ["Avaliações", String(e.total)],
              ["Média das notas", e.media !== null ? formatarNota(e.media) : "–"],
              ["Álbuns", String(e.porTipo.album)],
              ["Artistas e músicas", String(e.porTipo.artista + e.porTipo.musica)],
            ].map(([r, v]) => (
              <div key={r} className={`${card} p-3 sm:p-3.5`}>
                <p className="text-[11px] text-white/40 sm:text-xs">{r}</p>
                <p className="mt-1.5 text-xl font-semibold tabular-nums sm:text-2xl">{v}</p>
              </div>
            ))}
          </div>

          <div className={`${card} p-3 sm:p-4`}>
            <h3 className="mb-2 text-sm font-semibold sm:text-base">Distribuição das notas ({rotuloPeriodo})</h3>
            <GraficoBarras titulo="Quantidade de avaliações por nota" dados={e.distribuicao} />
          </div>

          <div className={`${card} p-3 sm:p-4`}>
            <h3 className="mb-2 text-sm font-semibold sm:text-base">{periodo === "tudo" ? "Avaliações por mês" : "Avaliações por dia"}</h3>
            <GraficoBarras titulo="Avaliações ao longo do tempo" dados={e.serie} cor="#d946ef" passoRotulo={e.serie.length > 14 ? 5 : e.serie.length > 8 ? 2 : 1} />
          </div>

          {e.generos.length > 0 && (
            <div className={`${card} p-3 sm:p-4`}>
              <h3 className="mb-2 text-sm font-semibold sm:text-base">Gêneros mais avaliados</h3>
              <BarrasHorizontais titulo="Gêneros mais avaliados" dados={e.generos.map((g) => ({ rotulo: g.nome, valor: g.total }))} />
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export async function SecaoRankings({ idUsuario, nome, ehDono }: Base) {
  const [melhores, favoritos] = await Promise.all([
    avaliacoesDoUsuario(idUsuario, "tudo", { ordem: "notas", limite: 100 }),
    favoritosDoUsuario(idUsuario),
  ]);

  return (
    <div className="space-y-12">
      <section>
        <TituloSecao titulo="Melhores notas" descricao="Os itens que mais ganharam nota alta." />
        {melhores.length === 0 ? (
          <EstadoVazio titulo="Ainda não há ranking" texto={ehDono ? "Avalie itens para montar o seu ranking." : `${nome} ainda não avaliou nada.`} />
        ) : (
          <div className="grid gap-5 lg:grid-cols-3">
            {TIPOS.map((tipo) => {
              const itens = melhores.filter((m) => m.tipo === tipo).slice(0, 5);
              return (
                <div key={tipo} className={`${card} p-3 sm:p-4`}>
                  <h3 className="mb-3 font-semibold">{ROTULO_PLURAL[tipo]}</h3>
                  {itens.length === 0 ? (
                    <p className="text-sm text-white/35">Nenhuma avaliação.</p>
                  ) : (
                    <ol className="space-y-3">
                      {itens.map((i, idx) => (
                        <li key={i.idAvaliacao} className="flex items-center gap-3">
                          <span className="w-4 text-sm tabular-nums text-white/35">{idx + 1}</span>
                          <Capa src={i.imagem} nome={i.titulo} alt="" className={`h-10 w-10 shrink-0 ${tipo === "artista" ? "rounded-full" : "rounded-md"}`} />
                          <Link href={linkItem(i.tipo, i.slug)} className="min-w-0 flex-1 truncate text-sm hover:text-violet-300">{i.titulo}</Link>
                          <span className="text-sm font-semibold tabular-nums text-amber-200">{formatarNota(i.nota)}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <TituloSecao titulo="Favoritos" />
        {favoritos.length === 0 ? (
          <EstadoVazio titulo="Nenhum favorito" texto={ehDono ? "Use “Favoritar” nas páginas de artistas, álbuns e músicas." : `${nome} ainda não favoritou nada.`} />
        ) : (
          <GradeItens itens={favoritos} />
        )}
      </section>
    </div>
  );
}
