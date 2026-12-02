import type { Metadata } from "next";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";
import { exigirLogin, obterTokenSessao } from "@/lib/sessao";
import { desconectarSpotifyAction } from "./actions";

export const metadata: Metadata = { title: "Estatísticas do Spotify | SoundProfile" };

type StatusSpotify = { conectado: boolean; nomeExibicao: string | null };
type EstatisticasSpotify = {
  periodo: string;
  nomeSpotify: string | null;
  conectadoEm: string;
  musicas: { spotifyId: string; titulo: string; artista: string; album: string; capa: string | null; duracaoMs: number | null; urlSpotify: string | null }[];
  artistas: { spotifyId: string; nome: string; imagem: string | null; generos: string[] }[];
  recentes: { spotifyId: string; titulo: string; artista: string; capa: string | null; tocadaEm: string; urlSpotify: string | null }[];
};

const PERIODOS = [
  { id: "short_term", nome: "Últimas 4 semanas" },
  { id: "medium_term", nome: "Últimos 6 meses" },
  { id: "long_term", nome: "Último ano" },
] as const;

function dataHora(valor: string) {
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? "Data indisponível" : data.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

function duracao(ms: number | null) {
  if (!ms || ms <= 0) return "";
  const minutos = Math.floor(ms / 60000);
  const segundos = Math.floor((ms % 60000) / 1000);
  return `${minutos}:${String(segundos).padStart(2, "0")}`;
}

export default async function EstatisticasSpotifyPage({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string; conectado?: string; desconectado?: string; erro?: string }>;
}) {
  const usuario = await exigirLogin();
  const token = await obterTokenSessao();
  const params = await searchParams;
  const periodo = PERIODOS.some((p) => p.id === params.periodo) ? params.periodo! : "medium_term";
  const headers = token ? { Authorization: `Bearer ${token}` } : {};

  let status: StatusSpotify = { conectado: false, nomeExibicao: null };
  try {
    status = await api<StatusSpotify>("/api/spotify/conectar/status", { headers });
  } catch {
    // A tela também serve para orientar a conexão quando a conta ainda não foi vinculada.
  }

  let dados: EstatisticasSpotify | null = null;
  let erroEstatisticas = "";
  if (status.conectado) {
    try {
      dados = await api<EstatisticasSpotify>(`/api/spotify/estatisticas?periodo=${periodo}`, { headers });
    } catch (erro) {
      erroEstatisticas = erro instanceof ApiError ? erro.message : "Não foi possível carregar as estatísticas agora.";
    }
  }

  return (
    <main className="min-h-screen bg-[#08070d] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-6xl">
        <Link href={`/perfil/${usuario.username}?aba=estatisticas`} className="text-sm text-violet-300 hover:text-violet-200">← Voltar ao perfil</Link>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-violet-400">Sua identidade musical</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Estatísticas do Spotify</h1>
            <p className="mt-2 text-sm text-white/50">Seus artistas, músicas favoritas e atividade recente.</p>
          </div>
          {status.conectado && (
            <form action={desconectarSpotifyAction}>
              <button className="rounded-lg border border-white/15 px-4 py-2.5 text-sm text-white/70 transition hover:border-red-400/40 hover:text-red-300">Desconectar Spotify</button>
            </form>
          )}
        </div>

        {params.conectado && <p className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-4 text-sm text-emerald-200">Spotify conectado com sucesso!</p>}
        {params.desconectado && <p className="mt-6 rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-white/70">Sua conta do Spotify foi desconectada.</p>}
        {params.erro && <p className="mt-6 rounded-xl border border-amber-400/20 bg-amber-500/10 p-4 text-sm text-amber-100">Não foi possível concluir a conexão. Confira a configuração do Spotify e tente novamente.</p>}

        {!status.conectado ? (
          <section className="mt-10 rounded-2xl border border-white/10 bg-white/[0.03] p-7 sm:p-10">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1ed760]/10 text-3xl text-[#1ed760]">♫</div>
            <h2 className="mt-5 text-2xl font-semibold">Conecte sua conta do Spotify</h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-white/55">Autorize o SoundProfile a consultar seus artistas e músicas mais ouvidos e suas reproduções recentes. A conexão é individual e você pode removê-la quando quiser.</p>
            <Link href="/spotify/conectar" className="mt-6 inline-flex rounded-xl bg-[#1ed760] px-5 py-3 text-sm font-bold text-black transition hover:bg-[#3be477]">Conectar com Spotify</Link>
          </section>
        ) : (
          <>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-white/55">Conectado como <strong className="text-white">{status.nomeExibicao || "Spotify"}</strong></p>
              <nav aria-label="Período das estatísticas" className="flex flex-wrap gap-2">
                {PERIODOS.map((p) => (
                  <Link key={p.id} href={`/spotify/estatisticas?periodo=${p.id}`} aria-current={periodo === p.id ? "page" : undefined}
                    className={`rounded-full border px-3 py-2 text-xs transition ${periodo === p.id ? "border-violet-400/40 bg-violet-500/20 text-white" : "border-white/10 text-white/50 hover:text-white"}`}>
                    {p.nome}
                  </Link>
                ))}
              </nav>
            </div>

            {erroEstatisticas && <p className="mt-6 rounded-xl border border-amber-400/20 bg-amber-500/10 p-4 text-sm text-amber-100">{erroEstatisticas}</p>}

            {dados && (
              <>
                <div className="mt-8 grid gap-8 lg:grid-cols-2">
                  <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
                    <h2 className="text-xl font-semibold">Suas músicas mais ouvidas</h2>
                    <p className="mt-1 text-xs text-white/40">Ranking de afinidade calculado pelo Spotify</p>
                    <ol className="mt-5 space-y-3">
                      {dados.musicas.map((m, i) => (
                        <li key={m.spotifyId} className="flex items-center gap-3">
                          <span className="w-5 text-sm tabular-nums text-white/35">{i + 1}</span>
                          {m.capa ? <img src={m.capa} alt="" className="h-12 w-12 rounded-lg object-cover" /> : <div className="h-12 w-12 rounded-lg bg-white/5" />}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{m.titulo}</p>
                            <p className="truncate text-xs text-white/45">{m.artista} · {m.album}</p>
                          </div>
                          <span className="text-xs text-white/35">{duracao(m.duracaoMs)}</span>
                        </li>
                      ))}
                      {dados.musicas.length === 0 && <li className="text-sm text-white/40">O Spotify ainda não disponibilizou um ranking de músicas para esse período.</li>}
                    </ol>
                  </section>

                  <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
                    <h2 className="text-xl font-semibold">Seus artistas mais ouvidos</h2>
                    <p className="mt-1 text-xs text-white/40">Os artistas com maior afinidade no período</p>
                    <ol className="mt-5 space-y-3">
                      {dados.artistas.map((a, i) => (
                        <li key={a.spotifyId} className="flex items-center gap-3">
                          <span className="w-5 text-sm tabular-nums text-white/35">{i + 1}</span>
                          {a.imagem ? <img src={a.imagem} alt="" className="h-12 w-12 rounded-full object-cover" /> : <div className="h-12 w-12 rounded-full bg-white/5" />}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{a.nome}</p>
                            <p className="truncate text-xs text-white/40">{a.generos.slice(0, 3).join(" · ") || "Artista"}</p>
                          </div>
                        </li>
                      ))}
                      {dados.artistas.length === 0 && <li className="text-sm text-white/40">O Spotify ainda não disponibilizou um ranking de artistas para esse período.</li>}
                    </ol>
                  </section>
                </div>

                <section className="mt-8 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-semibold">Reproduções recentes</h2>
                      <p className="mt-1 text-xs text-white/40">Até 50 registros disponibilizados pelo Spotify</p>
                    </div>
                    <span className="text-sm text-white/45">{dados.recentes.length} registros</span>
                  </div>
                  <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                    {dados.recentes.slice(0, 20).map((r, i) => (
                      <li key={`${r.spotifyId}-${r.tocadaEm}-${i}`} className="flex min-w-0 items-center gap-3 rounded-xl bg-white/[0.025] p-3">
                        {r.capa ? <img src={r.capa} alt="" className="h-11 w-11 rounded-lg object-cover" /> : <div className="h-11 w-11 rounded-lg bg-white/5" />}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{r.titulo}</p>
                          <p className="truncate text-xs text-white/45">{r.artista}</p>
                          <p className="mt-1 text-[11px] text-white/30">{dataHora(r.tocadaEm)}</p>
                        </div>
                      </li>
                    ))}
                    {dados.recentes.length === 0 && <li className="text-sm text-white/40">Nenhuma reprodução recente encontrada.</li>}
                  </ul>
                </section>

                <p className="mt-6 text-xs leading-5 text-white/35">Importante: os rankings são calculados pelo Spotify e não informam a quantidade exata de reproduções ou horas ouvidas. O histórico recente é limitado aos registros que a API disponibiliza. A conexão foi iniciada em {dataHora(dados.conectadoEm)}.</p>
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}
