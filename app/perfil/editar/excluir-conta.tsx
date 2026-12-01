"use client";

import { useActionState, useState } from "react";
import { excluirConta } from "./actions";

export default function ExcluirConta({ username }: { username: string }) {
  const [estado, formAction, pendente] = useActionState(excluirConta, {});
  const [confirmacao, setConfirmacao] = useState("");
  const esperado = `@${username}`;

  return (
    <section className="rounded-xl border border-red-500/30 bg-red-500/[0.04] p-5 sm:p-6">
      <h2 className="text-lg font-semibold text-red-300">Excluir conta</h2>
      <p className="mt-2 text-sm leading-6 text-white/65">
        Esta ação é permanente. Sua conta, perfil, biblioteca, avaliações, seguidores e demais dados associados serão excluídos. Não será possível desfazer.
      </p>

      <form action={formAction} className="mt-5 flex flex-col gap-4">
        <div>
          <p className="text-sm text-white/75">Para confirmar, digite exatamente este nome de usuário:</p>
          <p className="mt-2 font-mono text-sm font-bold text-white">{esperado}</p>
        </div>
        <label htmlFor="confirmar-exclusao" className="text-sm font-medium text-white/80">
          Confirmação
        </label>
        <input
          id="confirmar-exclusao"
          name="username"
          value={confirmacao}
          onChange={(e) => setConfirmacao(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          placeholder={esperado}
          className="w-full rounded-lg border border-red-500/30 bg-neutral-900 p-3 font-mono text-white outline-none transition placeholder:text-white/25 focus:border-red-400 focus:ring-2 focus:ring-red-500/20"
        />
        {estado.erro && <p role="alert" className="text-sm text-red-300">{estado.erro}</p>}
        <button
          type="submit"
          disabled={pendente || confirmacao !== esperado}
          className="self-start rounded-lg border border-red-500/40 bg-red-600/90 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-500 focus:outline-none focus:ring-2 focus:ring-red-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {pendente ? "Excluindo conta..." : "Excluir minha conta permanentemente"}
        </button>
      </form>
    </section>
  );
}
