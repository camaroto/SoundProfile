"use client";

import { useState, useTransition } from "react";
import { salvarAlbumBibliotecaAction } from "./actions";

type Status = "QUERO_OUVIR" | "OUVINDO" | "JA_OUVI";

export default function SeletorStatusBiblioteca({
  idAlbum,
  statusInicial,
  titulo,
  jaSalvo = true,
}: {
  idAlbum: number;
  statusInicial: Status;
  titulo: string;
  jaSalvo?: boolean;
}) {
  const [status, setStatus] = useState<Status>(statusInicial);
  const [statusSalvo, setStatusSalvo] = useState<Status | null>(jaSalvo ? statusInicial : null);
  const [mensagem, setMensagem] = useState("");
  const [salvando, iniciarTransicao] = useTransition();

  function confirmar() {
    setMensagem("");
    const dados = new FormData();
    dados.set("idAlbum", String(idAlbum));
    dados.set("status", status);

    iniciarTransicao(async () => {
      try {
        await salvarAlbumBibliotecaAction(dados);
        setStatusSalvo(status);
        setMensagem("Salvo na biblioteca!");
      } catch {
        setMensagem("Não foi possível salvar. Tente novamente.");
      }
    });
  }

  const alterado = status !== statusSalvo;

  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
      <select
        value={status}
        onChange={(e) => {
          setStatus(e.target.value as Status);
          setMensagem("");
        }}
        disabled={salvando}
        aria-label={`Escolher categoria de ${titulo}`}
        className="min-w-0 flex-1 rounded-lg border border-white/10 bg-neutral-900 px-2 py-2 text-[11px] text-white outline-none transition focus:border-violet-500 disabled:opacity-60"
      >
        <option value="QUERO_OUVIR">Quero ouvir</option>
        <option value="OUVINDO">Ouvindo</option>
        <option value="JA_OUVI">Já ouvi</option>
      </select>
      <button
        type="button"
        onClick={confirmar}
        disabled={!alterado || salvando}
        className="rounded-lg bg-violet-600 px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {salvando ? "Salvando..." : "Salvar"}
      </button>
      {mensagem && (
        <span role="status" className={`w-full text-[11px] ${mensagem.startsWith("Salvo") ? "text-emerald-400" : "text-red-400"}`}>
          {mensagem}
        </span>
      )}
    </div>
  );
}
