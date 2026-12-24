"use client";

import { useState } from "react";
import Link from "next/link";
import { responderAvaliacaoAction } from "@/app/avaliacoes/actions";
import type { TipoItem } from "@/lib/constantes";

export default function FormRespostaAvaliacao({
  tipo, idItem, idAvaliacao, logado,
}: {
  tipo: TipoItem; idItem: number; idAvaliacao: number; logado: boolean;
}) {
  const [aberto, setAberto] = useState(false);

  if (!logado) {
    return <Link href="/login" className="inline-flex text-xs font-medium text-violet-300 hover:text-violet-200">Entre para responder</Link>;
  }

  return (
    <div>
      <button type="button" aria-expanded={aberto} onClick={() => setAberto(!aberto)} className="text-xs font-medium text-violet-300 transition hover:text-violet-200 pointer-coarse:-my-2.5 pointer-coarse:py-2.5">
        {aberto ? "Cancelar resposta" : "Responder"}
      </button>
      {aberto && (
        <form action={responderAvaliacaoAction} className="mt-3 space-y-2">
          <input type="hidden" name="tipo" value={tipo} />
          <input type="hidden" name="idItem" value={idItem} />
          <input type="hidden" name="idAvaliacao" value={idAvaliacao} />
          <label htmlFor={`resposta-${idAvaliacao}`} className="block text-xs font-medium text-white/55">Sua resposta</label>
          <textarea id={`resposta-${idAvaliacao}`} name="resposta" required maxLength={1000} rows={2} placeholder="Escreva uma resposta..." className="w-full resize-y rounded-lg border border-white/10 bg-neutral-900/70 p-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-violet-500" />
          <div className="flex justify-end">
            <button type="submit" className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-violet-500">Enviar resposta</button>
          </div>
        </form>
      )}
    </div>
  );
}
