import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { api } from "@/lib/api";
import { exigirLogin, obterTokenSessao } from "@/lib/sessao";

type Item = { nome: string; artista?: string; reproducoes: number; minutos: number };
type Dados = {
  ano: number; mes: number;
  totais: { minutosExatos: number; minutosEstimados: number; reproducoes: number };
  topArtistas: Item[];
  topMusicas: Item[];
};

export default async function MesArquivoMusicalPage({
  params,
}: { params: Promise<{ ano: string; mes: string }> }) {
  await exigirLogin();
  const token = await obterTokenSessao();
  if (!token) redirect("/login");
  const { ano: anoTexto, mes: mesTexto } = await params;
  const ano = Number(anoTexto);
  const mes = Number(mesTexto);
  if (!Number.isInteger(ano) || !Number.isInteger(mes) || mes < 1 || mes > 12) notFound();

  let dados: Dados;
  try {
    dados = await api<Dados>(`/api/estatisticas-musicais/${ano}/${mes}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    notFound();
  }

  const titulo = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(ano, mes - 1, 1)));

  const lista = (nome: string, itens: Item[], artista = false) => (
    <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
      <h2 className="font-semibold">{nome}</h2>
      {itens.length === 0 ? <p className="mt-4 text-sm text-white/40">Ainda não há dados suficientes.</p> : (
        <ol className="mt-4 space-y-3">
          {itens.map((item, i) => (
            <li key={`${item.nome}-${i}`} className="flex items-center gap-3">
              <span className="w-5 text-sm tabular-nums text-white/35">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{item.nome}</p>
                {artista && item.artista && <p className="truncate text-xs text-white/40">{item.artista}</p>}
              </div>
              <span className="shrink-0 text-xs tabular-nums text-white/45">{item.reproducoes} plays</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );

  return (
    <main className="min-h-screen bg-[#08070d] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-4xl">
        <Link href="/perfil/arquivo-musical" className="text-sm text-violet-300 hover:text-violet-200">← Arquivo Musical</Link>
        <p className="mt-8 text-xs font-medium uppercase tracking-[0.18em] text-violet-300/70">Seu mês em música</p>
        <h1 className="mt-2 text-4xl font-semibold capitalize">{titulo}</h1>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
            <p className="text-3xl font-semibold tabular-nums">{(dados.totais.minutosExatos + dados.totais.minutosEstimados).toLocaleString("pt-BR")}</p>
            <p className="mt-1 text-xs text-white/40">Minutos ouvidos</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
            <p className="text-3xl font-semibold tabular-nums">{dados.totais.reproducoes.toLocaleString("pt-BR")}</p>
            <p className="mt-1 text-xs text-white/40">Reproduções</p>
          </div>
        </div>
        {dados.totais.minutosEstimados > 0 && <p className="mt-3 text-xs text-amber-200/70">Inclui {dados.totais.minutosEstimados} minutos estimados.</p>}
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {lista("Top 5 artistas", dados.topArtistas)}
          {lista("Top 5 músicas", dados.topMusicas, true)}
        </div>
      </div>
    </main>
  );
}
