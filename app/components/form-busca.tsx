"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Sugestao } from "@/lib/sugestoes-tipos";

const botao =
  "inline-flex items-center justify-center rounded-full bg-violet-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300";

const semAcento = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// Deixa em negrito o pedaço que a pessoa digitou ("nov" em "November Rain").
function Destaque({ texto, termo }: { texto: string; termo: string }) {
  const base = semAcento(texto).toLowerCase();
  const i = base.length === texto.length ? base.indexOf(semAcento(termo).toLowerCase().trim()) : -1;
  if (i < 0 || !termo.trim()) return <>{texto}</>;
  const fim = i + termo.trim().length;
  return (
    <>
      {texto.slice(0, i)}
      <strong className="font-semibold text-white">{texto.slice(i, fim)}</strong>
      {texto.slice(fim)}
    </>
  );
}

const respostas = new Map<string, Sugestao[]>();

// Campo de busca do site (Buscar e Músicas). Enquanto a pessoa digita, mostra sugestões de músicas e
// artistas, sem precisar apertar Enter. Teclado: setas navegam, Enter abre, Esc fecha.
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
  const [aberto, setAberto] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [ativo, setAtivo] = useState(-1);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  const controle = useRef<AbortController | null>(null);

  function aoDigitar(texto: string) {
    setValor(texto);
    setAtivo(-1);
    if (espera.current) clearTimeout(espera.current);
    controle.current?.abort();

    const termo = texto.trim();
    if (termo.length < 2) {
      setSugestoes([]);
      setAberto(false);
      setCarregando(false);
      return;
    }

    const guardada = respostas.get(termo.toLowerCase());
    if (guardada) {
      setSugestoes(guardada);
      setAberto(guardada.length > 0);
      return;
    }

    setCarregando(true);
    // Espera 250 ms depois da última tecla, para não consultar a cada letra.
    espera.current = setTimeout(async () => {
      const aborto = new AbortController();
      controle.current = aborto;
      try {
        const r = await fetch(`/api/sugestoes?${new URLSearchParams({ q: termo })}`, { signal: aborto.signal });
        const dados = r.ok ? ((await r.json()) as Sugestao[]) : [];
        respostas.set(termo.toLowerCase(), dados);
        setSugestoes(dados);
        setAberto(dados.length > 0);
      } catch {
        // pedido cancelado (a pessoa continuou digitando) ou sem conexão: mantém o que já estava na tela
      } finally {
        if (controle.current === aborto) setCarregando(false);
      }
    }, 250);
  }

  function aoTeclar(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      setAberto(false);
      setAtivo(-1);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (sugestoes.length === 0) return;
      e.preventDefault();
      setAberto(true);
      const passo = e.key === "ArrowDown" ? 1 : -1;
      // Posições: -1 (nenhuma) e 0..n-1 (as sugestões); as setas dão a volta.
      const total = sugestoes.length + 1;
      setAtivo((a) => ((a + 1 + passo + total) % total) - 1);
    } else if (e.key === "Enter" && ativo >= 0 && sugestoes[ativo]) {
      e.preventDefault();
      setAberto(false);
      router.push(sugestoes[ativo].href);
    }
  }

  return (
    <form
      action="/buscar"
      role="search"
      className="relative flex max-w-xl items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] p-1.5 pl-4 transition focus-within:border-violet-400/60 focus-within:ring-2 focus-within:ring-violet-500/25"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setAberto(false);
      }}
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
        role="combobox"
        aria-expanded={aberto}
        aria-controls="lista-sugestoes"
        aria-autocomplete="list"
        aria-activedescendant={ativo >= 0 ? `sugestao-${ativo}` : undefined}
        autoComplete="off"
        value={valor}
        onChange={(e) => aoDigitar(e.target.value)}
        onFocus={() => sugestoes.length > 0 && setAberto(true)}
        onKeyDown={aoTeclar}
        autoFocus={autoFocus}
        maxLength={80}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent py-2 text-white outline-none placeholder:text-neutral-500"
      />
      <button type="submit" className={botao}>Buscar</button>

      {aberto && (
        <ul
          id="lista-sugestoes"
          role="listbox"
          aria-label="Sugestões"
          onMouseDown={(e) => e.preventDefault()}
          className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-[#2e1065] bg-[#14121c] shadow-2xl shadow-black/60"
        >
          {sugestoes.map((s, i) => (
            <li
              key={`${s.tipo}-${s.href}`}
              id={`sugestao-${i}`}
              role="option"
              aria-selected={ativo === i}
              className={ativo === i ? "bg-violet-500/20" : "hover:bg-white/[0.06]"}
            >
              <a
                href={s.href}
                tabIndex={-1}
                className="flex items-center gap-3 px-3 py-2.5"
                onClick={(e) => {
                  e.preventDefault();
                  setAberto(false);
                  router.push(s.href);
                }}
              >
                <span className={`flex h-10 w-10 shrink-0 overflow-hidden bg-gradient-to-br from-violet-950 to-fuchsia-950 ${s.tipo === "artista" ? "rounded-full" : "rounded-lg"}`}>
                  {s.imagem && <img src={s.imagem} alt="" loading="lazy" className="h-full w-full object-cover" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-white/85"><Destaque texto={s.titulo} termo={valor} /></span>
                  <span className="block truncate text-xs text-white/45">{s.subtitulo}</span>
                </span>
                <span className="shrink-0 rounded-full border border-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wide text-white/40">
                  {s.tipo === "artista" ? "Artista" : s.spotify ? "Spotify" : "Música"}
                </span>
              </a>
            </li>
          ))}
          <li className="border-t border-white/[0.06] px-4 py-2 text-xs text-white/35" role="presentation">
            {carregando ? "Buscando…" : "Pressione Enter para ver todos os resultados."}
          </li>
        </ul>
      )}
    </form>
  );
}
