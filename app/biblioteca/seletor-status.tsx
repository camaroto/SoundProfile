"use client";

import { useState, useTransition } from "react";
import { salvarAlbumBibliotecaAction } from "./actions";

type Status = "QUERO_OUVIR" | "OUVINDO" | "JA_OUVI" | "FAVORITO";

export default function SeletorStatusBiblioteca({
  idAlbum,
  statusInicial,
  titulo,
}: {
  idAlbum: number;
  statusInicial: Status;
  titulo: string;
}) {
  const [status, setStatus] = useState<Status>(statusInicial);
  const [salvando, iniciarTransicao] = useTransition();

  function alterar(novoStatus: string) {
    const valor = novoStatus as Status;
    setStatus(valor);
    const dados = new FormData();
    dados.set("idAlbum", String(idAlbum));
    dados.set("status", valor);
    iniciarTransicao(async () => {
      await salvarAlbumBibliotecaAction(dados);
    });
  }

  return (
    <select
      value={status}
      onChange={(e) => alterar(e.target.value)}
      disabled={salvando}
      aria-label={`Alterar status de ${titulo}`}
      className="min-w-0 flex-1 rounded-lg border border-white/10 bg-neutral-900 px-2 py-2 text-[11px] text-white outline-none transition focus:border-violet-500 disabled:opacity-60"
    >
      <option value="QUERO_OUVIR">Quero ouvir</option>
      <option value="OUVINDO">Ouvindo</option>
      <option value="JA_OUVI">Já ouvi</option>
      <option value="FAVORITO">★ Favorito</option>
    </select>
  );
}
