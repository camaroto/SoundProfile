"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Capa } from "@/app/components/ui";
import type { Membro } from "@/lib/comunidade";

export default function PainelMembrosBusca({ membros, q }: { membros: Membro[]; q: string }) {
  const painel = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function fecharAoClicarFora(event: PointerEvent) {
      if (painel.current?.open && event.target instanceof Node && !painel.current.contains(event.target)) {
        painel.current.open = false;
      }
    }

    document.addEventListener("pointerdown", fecharAoClicarFora);
    return () => document.removeEventListener("pointerdown", fecharAoClicarFora);
  }, []);

  return (
    <details ref={painel} className="group relative mt-4 w-fit">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-2.5 text-sm font-semibold text-violet-200 transition hover:border-violet-400/60 hover:bg-violet-500/15 [&::-webkit-details-marker]:hidden">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
        Membros encontrados
        <span className="rounded-full bg-violet-400/20 px-2 py-0.5 text-xs">{membros.length}</span>
        <span aria-hidden="true" className="text-xs transition group-open:rotate-180">⌄</span>
      </summary>
      <div className="absolute left-0 top-full z-30 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-white/10 bg-[#15151b] p-2 shadow-2xl shadow-black/50">
        <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-white/40">Pessoas com “{q}”</p>
        <ul className="max-h-80 overflow-y-auto">
          {membros.map((m) => (
            <li key={m.idUsuario}>
              <Link href={`/perfil/${m.username}`} className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-white/[0.06]">
                <Capa src={m.avatar} nome={m.nomeExibicao || m.username} alt="" className="h-10 w-10 shrink-0 rounded-full" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-white">{m.nomeExibicao || m.username}</span>
                  <span className="block truncate text-xs text-white/40">@{m.username}</span>
                </span>
                <span aria-hidden="true" className="text-white/30">→</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href={`/membros?q=${encodeURIComponent(q)}`} className="mt-1 block rounded-xl border-t border-white/[0.06] px-3 py-3 text-center text-xs font-semibold text-violet-300 transition hover:bg-white/[0.04] hover:text-white">
          Ver todos os membros →
        </Link>
      </div>
    </details>
  );
}
