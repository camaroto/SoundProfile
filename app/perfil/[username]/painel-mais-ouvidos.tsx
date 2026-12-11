"use client";

import { useRef, useState } from "react";
import { Capa } from "@/app/components/ui";
import { PERIODOS_MAIS_OUVIDOS, type ItemMaisOuvido, type MaisOuvidos } from "@/lib/mais-ouvidos";

const ABAS = [
  { id: "artistas", rotulo: "Artistas" },
  { id: "albuns", rotulo: "Álbuns" },
  { id: "faixas", rotulo: "Músicas" },
] as const;
type Aba = (typeof ABAS)[number]["id"];

function formatarTempo(minutos: number) {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return horas > 0 ? `${horas}h ${resto}min` : `${resto} min`;
}

function Linha({ posicao, item, redondo }: { posicao: number; item: ItemMaisOuvido; redondo: boolean }) {
  const detalhes = [
    item.reproducoes > 0 ? `${item.reproducoes.toLocaleString("pt-BR")} reproduç${item.reproducoes === 1 ? "ão" : "ões"}` : null,
    item.minutos > 0 ? formatarTempo(item.minutos) : null,
  ].filter(Boolean);

  return (
    <li className="flex items-center gap-3 py-2">
      <span className="w-6 shrink-0 text-center text-sm font-semibold tabular-nums text-white/35">{posicao}</span>
      <Capa
        src={item.capa ?? null}
        nome={item.nome}
        alt={`Capa de ${item.nome}`}
        className={`h-12 w-12 shrink-0 text-lg ${redondo ? "rounded-full" : "rounded-lg"}`}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{item.nome}</p>
        {item.artista && <p className="truncate text-xs text-white/40">{item.artista}</p>}
      </div>
      {detalhes.length > 0 && <p className="shrink-0 text-right text-xs text-white/45">{detalhes.join(" · ")}</p>}
    </li>
  );
}

export default function PainelMaisOuvidos({ username, inicial }: { username: string; inicial: MaisOuvidos }) {
  const [periodo, setPeriodo] = useState(inicial.periodo);
  const [aba, setAba] = useState<Aba>("artistas");
  const [dados, setDados] = useState(inicial);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(false);
  const guardados = useRef<Record<string, MaisOuvidos>>({ [inicial.periodo]: inicial });
  const ultimoPedido = useRef(inicial.periodo);

  async function trocarPeriodo(novo: string) {
    if (novo === periodo) return;
    setPeriodo(novo);
    setErro(false);
    ultimoPedido.current = novo;

    const guardado = guardados.current[novo];
    if (guardado) {
      setDados(guardado);
      return;
    }
    setCarregando(true);
    try {
      const resposta = await fetch(`/api/estatisticas-musicais/mais-ouvidos/${encodeURIComponent(username)}?periodo=${novo}`);
      if (!resposta.ok) throw new Error();
      const novos = (await resposta.json()) as MaisOuvidos;
      guardados.current[novo] = novos;
      if (ultimoPedido.current === novo) setDados(novos);
    } catch {
      if (ultimoPedido.current === novo) setErro(true);
    } finally {
      if (ultimoPedido.current === novo) setCarregando(false);
    }
  }

  const itens = dados[aba];

  return (
    <div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Tipo" className="flex gap-1 rounded-xl bg-black/25 p-1">
          {ABAS.map((a) => (
            <button
              key={a.id}
              type="button"
              role="tab"
              aria-selected={aba === a.id}
              onClick={() => setAba(a.id)}
              className={`rounded-lg px-3 py-1.5 text-sm transition ${
                aba === a.id ? "bg-white/10 text-white" : "text-white/50 hover:text-white"
              }`}
            >
              {a.rotulo}
            </button>
          ))}
        </div>
        <div aria-label="Período" className="flex flex-wrap gap-1.5">
          {PERIODOS_MAIS_OUVIDOS.map((p) => (
            <button
              key={p.valor}
              type="button"
              aria-pressed={periodo === p.valor}
              onClick={() => void trocarPeriodo(p.valor)}
              className={`rounded-full border px-3 py-1 text-xs transition ${
                periodo === p.valor
                  ? "border-[#1ed760]/50 bg-[#1ed760]/15 text-white"
                  : "border-white/10 text-white/50 hover:border-[#1ed760]/30 hover:text-white"
              }`}
            >
              {p.rotulo}
            </button>
          ))}
        </div>
      </div>

      <div className={`mt-3 transition-opacity ${carregando ? "opacity-50" : ""}`} aria-busy={carregando}>
        {erro ? (
          <p role="alert" className="py-6 text-sm text-red-300">Não foi possível carregar este período. Tente de novo.</p>
        ) : itens.length === 0 ? (
          <p className="py-6 text-sm text-white/45">Nada registrado neste período.</p>
        ) : (
          <ol className="divide-y divide-white/[0.05]">
            {itens.map((item, i) => (
              <Linha key={`${item.nome}-${item.artista ?? ""}`} posicao={i + 1} item={item} redondo={aba === "artistas"} />
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
