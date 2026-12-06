"use client";

import { useState, type ReactNode } from "react";

const ABAS = [
  { id: "visao", rotulo: "Visão geral" },
  { id: "avaliacoes", rotulo: "Avaliações" },
  { id: "estatisticas", rotulo: "Estatísticas" },
  { id: "rankings", rotulo: "Rankings e favoritos" },
] as const;

type AbaId = typeof ABAS[number]["id"];

export default function AbasPerfil({
  abaInicial, visao, avaliacoes, estatisticas, rankings,
}: {
  abaInicial: AbaId;
  visao: ReactNode;
  avaliacoes: ReactNode;
  estatisticas: ReactNode;
  rankings: ReactNode;
}) {
  const [aba, setAba] = useState<AbaId>(abaInicial);
  const paineis: Record<AbaId, ReactNode> = {
    visao, avaliacoes, estatisticas, rankings,
  };

  return (
    <>
      <nav aria-label="Seções do perfil" className="mt-10 flex gap-2 overflow-x-auto border-b border-white/10 pb-3">
        {ABAS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={aba === item.id}
            aria-controls={`painel-perfil-${item.id}`}
            onClick={() => setAba(item.id)}
            className={`shrink-0 rounded-lg px-4 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
              aba === item.id ? "bg-violet-500/20 text-white" : "text-white/50 hover:bg-white/5 hover:text-white"
            }`}
          >
            {item.rotulo}
          </button>
        ))}
      </nav>
      <section role="tabpanel" id={`painel-perfil-${aba}`} className="mt-8 min-w-0" tabIndex={0}>
        {paineis[aba]}
      </section>
    </>
  );
}
