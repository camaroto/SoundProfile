"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { IconeCarregando, IconeCheck, IconeMais, IconeSetaBaixo } from "@/app/components/botoes-acao";
import { salvarAlbumBibliotecaAction } from "./actions";

type Status = "QUERO_OUVIR" | "OUVINDO" | "JA_OUVI";

const OPCOES: { valor: Status; rotulo: string; ponto: string }[] = [
  { valor: "QUERO_OUVIR", rotulo: "Quero ouvir", ponto: "bg-sky-400" },
  { valor: "OUVINDO", rotulo: "Ouvindo", ponto: "bg-amber-400" },
  { valor: "JA_OUVI", rotulo: "Já ouvi", ponto: "bg-emerald-400" },
];

/**
 * Status do álbum na biblioteca. Quem ainda não tem o álbum vê "Adicionar à biblioteca"; quem já tem
 * vê o status atual e troca na hora (sem botão "Salvar").
 */
export default function SeletorStatusBiblioteca({
  idAlbum,
  statusInicial,
  titulo,
  tamanho = "md",
}: {
  idAlbum: number;
  statusInicial: Status | null;
  titulo: string;
  tamanho?: "md" | "sm";
}) {
  const [status, setStatus] = useState<Status | null>(statusInicial);
  const [resultado, setResultado] = useState<"ok" | "erro" | null>(null);
  const [salvando, iniciar] = useTransition();
  const temporizador = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(temporizador.current), []);

  function salvar(novo: Status) {
    const anterior = status;
    setStatus(novo);
    setResultado(null);
    const dados = new FormData();
    dados.set("idAlbum", String(idAlbum));
    dados.set("status", novo);

    iniciar(async () => {
      try {
        await salvarAlbumBibliotecaAction(dados);
        setResultado("ok");
        window.clearTimeout(temporizador.current);
        temporizador.current = window.setTimeout(() => setResultado(null), 2200);
      } catch {
        setStatus(anterior);
        setResultado("erro");
      }
    });
  }

  const altura = tamanho === "md" ? "h-11 text-sm" : "h-9 text-xs";
  const aviso = (
    <>
      <span role="status" aria-live="polite" className="sr-only">{resultado === "ok" ? "Salvo na biblioteca" : ""}</span>
      {resultado === "erro" && <span role="alert" className="mt-1 block text-[11px] text-red-300">Não foi possível salvar. Tente de novo.</span>}
    </>
  );

  if (status === null) {
    return (
      <div className={tamanho === "sm" ? "w-full" : undefined}>
        <button
          type="button"
          onClick={() => salvar("QUERO_OUVIR")}
          disabled={salvando}
          className={`inline-flex w-full items-center justify-center gap-2 rounded-full border border-violet-400/35 bg-violet-500/10 px-4 font-semibold text-violet-100 transition hover:border-violet-300/60 hover:bg-violet-500/20 active:scale-[.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 disabled:opacity-60 ${altura}`}
        >
          {salvando ? <IconeCarregando /> : <IconeMais className="h-4 w-4" />}
          {salvando ? "Adicionando..." : "Adicionar à biblioteca"}
        </button>
        {aviso}
      </div>
    );
  }

  const atual = OPCOES.find((o) => o.valor === status) ?? OPCOES[0];
  return (
    <div className={tamanho === "sm" ? "w-full" : "min-w-[11rem]"}>
      <div className="relative">
        <span aria-hidden="true" className={`pointer-events-none absolute left-3.5 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full ${atual.ponto}`} />
        <select
          value={status}
          onChange={(e) => salvar(e.target.value as Status)}
          disabled={salvando}
          aria-label={`Status de ${titulo} na biblioteca`}
          className={`w-full appearance-none rounded-full border border-white/12 bg-white/[.05] pl-8 pr-9 font-medium text-white outline-none transition hover:border-violet-400/40 focus:border-violet-400 focus-visible:ring-2 focus-visible:ring-violet-400/40 disabled:opacity-70 ${altura}`}
        >
          {OPCOES.map((o) => <option key={o.valor} value={o.valor} className="bg-[#171322] text-white">{o.rotulo}</option>)}
        </select>
        <span aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-white/50">
          {salvando ? <IconeCarregando /> : resultado === "ok" ? <IconeCheck className="h-4 w-4 text-emerald-400" /> : <IconeSetaBaixo />}
        </span>
      </div>
      {aviso}
    </div>
  );
}
