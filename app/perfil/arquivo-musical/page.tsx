import Link from "next/link";
import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import { exigirLogin, obterTokenSessao } from "@/lib/sessao";
import ImportarHistoricoSpotify from "./importar-spotify";
import ImportarHistoricoYoutube from "./importar-youtube";

type Mes = {
  ano: number;
  mes: number;
  minutosExatos: number;
  minutosEstimados: number;
  reproducoes: number;
};

const nomeMes = (ano: number, mes: number) =>
  new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(ano, mes - 1, 1)));

export default async function ArquivoMusicalPage() {
  await exigirLogin();
  const token = await obterTokenSessao();
  if (!token) redirect("/login");

  let meses: Mes[] = [];
  let erro = false;
  try {
    meses = await api<Mes[]>("/api/estatisticas-musicais/arquivo", {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    erro = true;
  }

  return (
    <main className="min-h-screen bg-[#08070d] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="text-sm text-violet-300 hover:text-violet-200">← Voltar ao perfil</Link>
        <p className="mt-8 text-xs font-medium uppercase tracking-[0.18em] text-violet-300/70">Memórias em reprodução</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">Arquivo Musical</h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-white/50">
          Cada mês guarda um retrato do que você ouviu em todas as plataformas conectadas.
        </p>

        <div className="mt-8 space-y-4">
          <ImportarHistoricoSpotify />
          <ImportarHistoricoYoutube />
        </div>
        {erro ? (
          <div className="mt-8 rounded-2xl border border-red-400/20 bg-red-400/5 p-5 text-sm text-red-200">
            Não foi possível carregar seu histórico agora. Tente novamente mais tarde.
          </div>
        ) : meses.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.025] p-6">
            <h2 className="font-semibold">Seu arquivo está começando</h2>
            <p className="mt-2 text-sm leading-6 text-white/45">
              Assim que as plataformas começarem a registrar reproduções, seus meses aparecerão aqui.
              Para trazer o que você ouviu antes de conectar, importe o histórico do Spotify acima.
            </p>
            <Link href="/perfil/editar" className="mt-4 inline-flex rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-semibold hover:bg-violet-400">
              Conectar plataformas
            </Link>
          </div>
        ) : (
          <div className="mt-8 space-y-3">
            {meses.map((m) => (
              <Link key={`${m.ano}-${m.mes}`} href={`/perfil/arquivo-musical/${m.ano}/${m.mes}`}
                className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.025] p-5 transition hover:border-violet-400/30 hover:bg-violet-500/[0.06]">
                <div>
                  <p className="font-semibold capitalize">{nomeMes(m.ano, m.mes)}</p>
                  <p className="mt-1 text-xs text-white/40">{m.reproducoes.toLocaleString("pt-BR")} reproduções registradas</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold tabular-nums">{(m.minutosExatos + m.minutosEstimados).toLocaleString("pt-BR")} min</p>
                  {m.minutosEstimados > 0 && <p className="mt-1 text-xs text-amber-200/70">inclui {m.minutosEstimados} estimados</p>}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
