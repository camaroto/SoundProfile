"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Sugestao } from "@/lib/sugestoes-tipos";
import { Capa } from "@/app/components/ui";

const botao =
  "inline-flex items-center justify-center rounded-full bg-violet-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300";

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
  const [sugestoes, setSugestoes] = useState<Sugestao[]>([]);
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    setValor(q);
  }, [q]);

  // Atualiza somente as sugestões de músicas. O campo não é desmontado
  // durante a consulta, então o cursor e o texto digitado permanecem intactos.
  useEffect(() => {
    const termo = valor.trim();
    if (termo.length < 2) {
      setSugestoes([]);
      setCarregando(false);
      return;
    }

    const controlador = new AbortController();
    const atraso = window.setTimeout(async () => {
      setCarregando(true);
      try {
        const resposta = await fetch(`/api/sugestoes?q=${encodeURIComponent(termo)}`, {
          signal: controlador.signal,
          cache: "no-store",
        });
        if (!resposta.ok) throw new Error("Falha ao buscar sugestões");
        const dados: Sugestao[] = await resposta.json();
        if (!controlador.signal.aborted) {
          setSugestoes(dados.filter((item) => item.tipo === "musica"));
        }
      } catch (erro) {
        if (!controlador.signal.aborted) setSugestoes([]);
      } finally {
        if (!controlador.signal.aborted) setCarregando(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(atraso);
      controlador.abort();
    };
  }, [valor]);

  function aoBuscar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const termo = valor.trim().slice(0, 80);
    const destino = termo
      ? `/buscar?${new URLSearchParams({ q: termo })}`
      : "/buscar";

    router.push(destino, { scroll: false });
  }

  const mostrarSugestoes = valor.trim().length >= 2 && (sugestoes.length > 0 || carregando);

  return (
    <form
      action="/buscar"
      method="get"
      onSubmit={aoBuscar}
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
        onChange={(e) => setValor(e.target.value)}
        autoFocus={autoFocus}
        maxLength={80}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent py-2 text-white outline-none placeholder:text-neutral-500"
      />
      <button type="submit" className={botao}>Buscar</button>

      {mostrarSugestoes && (
        <div className="absolute left-0 right-0 top-[calc(100%+10px)] z-30 overflow-hidden rounded-2xl border border-white/10 bg-[#151519] shadow-2xl">
          {carregando && sugestoes.length === 0 ? (
            <p className="px-4 py-3 text-xs text-white/45">Procurando músicas...</p>
          ) : (
            <ul>
              {sugestoes.map((item, indice) => (
                <li key={`${item.href}-${indice}`}>
                  <Link
                    href={item.href}
                    scroll={false}
                    className="flex items-center gap-3 border-b border-white/[0.06] px-4 py-3 transition last:border-0 hover:bg-violet-500/10"
                  >
                    <Capa src={item.imagem} nome={item.titulo} alt="" className="h-10 w-10 shrink-0 rounded-lg" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-white">{item.titulo}</span>
                      <span className="block truncate text-xs text-white/45">{item.subtitulo}</span>
                    </span>
                    {item.spotify && <span className="shrink-0 text-[10px] text-white/35">Spotify</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </form>
  );
}
