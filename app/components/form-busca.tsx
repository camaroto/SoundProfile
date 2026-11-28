"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const botao =
  "inline-flex items-center justify-center rounded-full bg-violet-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300";

// A busca atualiza os resultados na própria página; não abre lista flutuante de sugestões.
export default function FormBusca({
  q = "",
  autoFocus = false,
  placeholder = "Artistas, álbuns, músicas, membros...",
}: {
  q?: string;
  autoFocus?: boolean;
  placeholder?: string;
}) {
  const router = useRouter();
  const [valor, setValor] = useState(q);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => setValor(q), [q]);

  function aoDigitar(texto: string) {
    setValor(texto);
    if (espera.current) clearTimeout(espera.current);
    espera.current = setTimeout(() => {
      const termo = texto.trim();
      const destino = termo ? `/buscar?${new URLSearchParams({ q: termo })}` : "/buscar";
      router.replace(destino, { scroll: false });
    }, 300);
  }

  useEffect(() => () => {
    if (espera.current) clearTimeout(espera.current);
  }, []);

  return (
    <form
      action="/buscar"
      role="search"
      className="relative flex max-w-xl items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] p-1.5 pl-4 transition focus-within:border-violet-400/60 focus-within:ring-2 focus-within:ring-violet-500/25"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 shrink-0 text-white/40" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="7" />
        <path d="m21 21-4.3-4.3" />
      </svg>
      <label htmlFor="q" className="sr-only">Buscar</label>
      <input
        id="q"
        name="q"
        type="search"
        autoComplete="off"
        value={valor}
        onChange={(e) => aoDigitar(e.target.value)}
        autoFocus={autoFocus}
        maxLength={80}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent py-2 text-white outline-none placeholder:text-neutral-500"
      />
      <button type="submit" className={botao}>Buscar</button>
    </form>
  );
}
