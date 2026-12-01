"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { DiscoRatingInput } from "@/app/components/disco-rating";
import { salvarAvaliacaoPerfilAction, type EstadoAvaliacaoPerfil } from "@/app/avaliacoes-perfil/actions";

const botao = "rounded-lg bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 disabled:cursor-not-allowed disabled:opacity-40";

export default function PainelAvaliacaoPerfil({
  idAvaliado,
  logado,
  minha,
  nome,
}: {
  idAvaliado: number;
  logado: boolean;
  minha: { nota: number; comentario: string } | null;
  nome: string;
}) {
  const [estado, formAction, pendente] = useActionState<EstadoAvaliacaoPerfil, FormData>(salvarAvaliacaoPerfilAction, {});
  const [nota, setNota] = useState(minha?.nota ?? 0);
  const [comentario, setComentario] = useState(minha?.comentario ?? "");

  if (!logado) {
    return (
      <div className="rounded-xl border border-violet-400/15 bg-violet-500/[0.06] p-4">
        <p className="text-sm text-white/65">Entre na sua conta para avaliar o perfil de {nome}.</p>
        <Link href="/login" className="mt-3 inline-flex rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500">Entrar para avaliar</Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4 rounded-xl border border-white/[0.08] bg-white/[0.025] p-4">
      <input type="hidden" name="idAvaliado" value={idAvaliado} />
      <input type="hidden" name="nota" value={nota || ""} />
      <div>
        <p className="mb-3 text-sm font-medium text-white/75">Sua nota para este perfil</p>
        <DiscoRatingInput valor={nota} onChange={setNota} tamanho={34} />
      </div>
      <div>
        <label htmlFor="comentario-avaliacao-perfil" className="mb-2 block text-sm font-medium text-white/70">Comentário (opcional)</label>
        <textarea
          id="comentario-avaliacao-perfil"
          name="comentario"
          value={comentario}
          onChange={(e) => setComentario(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="O que você acha desse membro?"
          className="w-full resize-none rounded-lg border border-white/10 bg-neutral-900 p-3 text-sm text-white outline-none placeholder:text-neutral-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/25"
        />
        <p className="mt-1 text-right text-xs text-white/30">{comentario.length}/500</p>
      </div>
      {estado.erro && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{estado.erro}</p>}
      <button type="submit" disabled={pendente || nota === 0} className={botao}>
        {pendente ? "Salvando..." : minha ? "Atualizar avaliação" : "Publicar avaliação"}
      </button>
      <p role="status" aria-live="polite" className="text-xs text-emerald-300">{estado.ok ? "Sua avaliação foi salva!" : ""}</p>
      {minha && <p className="text-xs text-white/35">Você já avaliou este perfil. Ao salvar novamente, sua avaliação será atualizada.</p>}
    </form>
  );
}
