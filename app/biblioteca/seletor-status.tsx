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

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <select
        value={status}
        onChange={(e) => {
          setStatus(e.target.value as Status);
          setMensagem("");
        }}
        disabled={salvando}
        aria-label={`Escolher categoria de ${titulo}`}
        className="h-9 w-full min-w-0 rounded-lg border border-violet-400/20 bg-[#171322] px-3 text-xs text-white outline-none transition focus:border-violet-500 disabled:opacity-60"
      >
        <option value="QUERO_OUVIR">Quero ouvir</option>
        <option value="OUVINDO">Ouvindo</option>
        <option value="JA_OUVI">Já ouvi</option>
      </select>
      <button
        type="button"
        onClick={confirmar}
        disabled={salvando}
        className="h-9 w-full rounded-lg border border-violet-400/20 bg-violet-500/10 px-3 text-xs font-semibold text-violet-200 transition hover:border-violet-400/40 hover:bg-violet-500/20 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {salvando ? "Salvando..." : "Salvar"}
      </button>
      <span role="status" aria-live="polite" className={`min-h-3.5 w-full text-[10px] ${mensagem.startsWith("Salvo") ? "text-emerald-400" : mensagem ? "text-red-400" : "text-transparent"}`}>
        {mensagem || " "}
      </span>
    </div>
  );
}
