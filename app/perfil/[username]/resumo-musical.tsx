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

function minutos(valor: number) {
  const horas = Math.floor(valor / 60);
  const resto = valor % 60;
  return horas > 0 ? `${horas}h ${resto}min` : `${resto} min`;
}

export default async function ResumoMusicalGlobal({ username, mostrarArquivo }: { username: string; mostrarArquivo: boolean }) {
  let dados: Resumo;
  try {
    dados = await api<Resumo>(`/api/estatisticas-musicais/publico/${encodeURIComponent(username)}`);
  } catch {
    return null;
  }

  const temDados = dados.totais.reproducoesRegistradas > 0;

  return (
    <section className="mt-6 max-w-3xl rounded-2xl border border-violet-400/15 bg-violet-500/[0.045] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-violet-300/70">Sua jornada musical</p>
          <h2 className="mt-1 text-lg font-semibold">Estatísticas globais</h2>
        </div>
        <Link href="/perfil/arquivo-musical" className="text-sm text-violet-300 transition hover:text-violet-200">
          Arquivo Musical →
        </Link>
      </div>
      {!temDados ? (
        <p className="mt-4 text-sm leading-6 text-white/45">
          As reproduções das plataformas conectadas aparecerão aqui conforme forem registradas.
        </p>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-black/20 p-3">
              <p className="text-2xl font-semibold tabular-nums">{minutos(dados.totais.minutosExatos)}</p>
              <p className="mt-1 text-xs text-white/45">Minutos confirmados</p>
            </div>
            <div className="rounded-xl bg-black/20 p-3">
              <p className="text-2xl font-semibold tabular-nums">{dados.totais.reproducoesRegistradas.toLocaleString("pt-BR")}</p>
              <p className="mt-1 text-xs text-white/45">Reproduções registradas</p>
            </div>
          </div>
          {dados.totais.minutosEstimados > 0 && (
            <p className="mt-3 text-xs text-amber-200/70">
              + {minutos(dados.totais.minutosEstimados)} estimados (exibidos separadamente)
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
    </section>
  );
}
