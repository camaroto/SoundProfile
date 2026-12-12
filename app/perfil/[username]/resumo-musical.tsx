import { api } from "@/lib/api";
import Link from "next/link";

type Resumo = {
  totais: {
    minutosExatos: number;
    minutosEstimados: number;
    reproducoesRegistradas: number;
    faixasDiferentes: number;
  };
  artistaMaisOuvido: { nome?: string; reproducoes?: number };
  musicaMaisOuvida: { nome?: string; artista?: string; reproducoes?: number };
};
type ItemMensal = { nome: string; artista?: string; reproducoes: number };
type MesAtual = { totais: { minutosExatos: number; minutosEstimados: number; reproducoes: number }; topArtistas: ItemMensal[]; topMusicas: ItemMensal[] };

function totalMinutos(t: { minutosExatos: number; minutosEstimados: number }) {
  return t.minutosExatos + t.minutosEstimados;
}

function minutos(valor: number) {
  const horas = Math.floor(valor / 60);
  const resto = valor % 60;
  return horas > 0 ? `${horas}h ${resto}min` : `${resto} min`;
}

export default async function ResumoMusicalGlobal({ username, mostrarArquivo }: { username: string; mostrarArquivo: boolean }) {
  let dados: Resumo;
  let mensal: MesAtual | null = null;
  const agora = new Date();
  const partes = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Campo_Grande", year: "numeric", month: "2-digit" }).formatToParts(agora);
  const ano = Number(partes.find((p) => p.type === "year")?.value);
  const mes = Number(partes.find((p) => p.type === "month")?.value);
  try {
    [dados, mensal] = await Promise.all([
      api<Resumo>(`/api/estatisticas-musicais/publico/${encodeURIComponent(username)}`),
      api<MesAtual>(`/api/estatisticas-musicais/publico/${encodeURIComponent(username)}/${ano}/${mes}`).catch(() => null),
    ]);
  } catch {
    return null;
  }

  const temDados = dados.totais.reproducoesRegistradas > 0 || dados.totais.minutosExatos > 0 || dados.totais.minutosEstimados > 0;

  return (
    <section className="mt-6 max-w-3xl rounded-2xl border border-violet-400/15 bg-violet-500/[0.045] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-violet-300/70">Sua jornada musical</p>
          <h2 className="mt-1 text-lg font-semibold">Estatísticas globais</h2>
        </div>
        {mostrarArquivo && (
          <Link href="/perfil/arquivo-musical" className="text-sm text-violet-300 transition hover:text-violet-200">
            Arquivo Musical →
          </Link>
        )}
      </div>
      {!temDados ? (
        <p className="mt-4 text-sm leading-6 text-white/45">
          As reproduções das plataformas conectadas aparecerão aqui conforme forem registradas.
        </p>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-black/20 p-3">
              <p className="text-2xl font-semibold tabular-nums">{minutos(totalMinutos(dados.totais))}</p>
              <p className="mt-1 text-xs text-white/45">Tempo ouvido</p>
            </div>
            <div className="rounded-xl bg-black/20 p-3">
              <p className="text-2xl font-semibold tabular-nums">{dados.totais.reproducoesRegistradas.toLocaleString("pt-BR")}</p>
              <p className="mt-1 text-xs text-white/45">Reproduções registradas</p>
            </div>
          </div>
          {dados.totais.minutosEstimados > 0 && (
            <p className="mt-3 text-xs text-amber-200/70">
              Inclui {minutos(dados.totais.minutosEstimados)} de tempo estimado
            </p>
          )}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs text-white/40">Artista mais ouvido</p>
              <p className="mt-1 font-medium">{dados.artistaMaisOuvido.nome || "Ainda não identificado"}</p>
            </div>
            <div>
              <p className="text-xs text-white/40">Música mais ouvida</p>
              <p className="mt-1 font-medium">{dados.musicaMaisOuvida.nome || "Ainda não identificada"}</p>
              {dados.musicaMaisOuvida.artista && <p className="text-xs text-white/40">{dados.musicaMaisOuvida.artista}</p>}
            </div>
          </div>
        </>
      )}
      {mensal && (
        <div className="mt-5 border-t border-white/10 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">Este mês</h3>
            <span className="text-xs text-violet-300/70">{new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "America/Campo_Grande" }).format(agora)}</span>
          </div>
          <p className="mt-2 text-sm text-white/50">
            {totalMinutos(mensal.totais)} minutos ouvidos · {mensal.totais.reproducoes} reproduções registradas
          </p>
          {mensal.totais.minutosEstimados > 0 && <p className="mt-1 text-xs text-amber-200/70">Inclui {mensal.totais.minutosEstimados} minutos estimados</p>}
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs text-white/40">Top 5 artistas</p>
              {mensal.topArtistas.length ? <ol className="mt-2 space-y-1">{mensal.topArtistas.map((item, i) => <li key={item.nome} className="truncate text-sm"><span className="mr-2 text-white/35">{i + 1}.</span>{item.nome}</li>)}</ol> : <p className="mt-2 text-xs text-white/35">Ainda sem dados.</p>}
            </div>
            <div>
              <p className="text-xs text-white/40">Top 5 músicas</p>
              {mensal.topMusicas.length ? <ol className="mt-2 space-y-1">{mensal.topMusicas.map((item, i) => <li key={item.nome + (item.artista || "")} className="truncate text-sm"><span className="mr-2 text-white/35">{i + 1}.</span>{item.nome}</li>)}</ol> : <p className="mt-2 text-xs text-white/35">Ainda sem dados.</p>}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
