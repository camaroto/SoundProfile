/**
 * Kit de botões de ação (estrela, compartilhar, adicionar, remover...). Todos usam os mesmos
 * tamanhos, bordas e cores, para o site inteiro ter a mesma cara.
 * Sem "use client": serve para componentes de servidor e de cliente.
 */

export type TamanhoBotao = "md" | "sm";
/** "capa": translúcido, para ficar por cima de uma imagem. */
export type VarianteBotao = "normal" | "capa";

const TAMANHOS: Record<TamanhoBotao, string> = { md: "h-11 w-11", sm: "h-9 w-9" };

export function baseBotaoIcone(tamanho: TamanhoBotao = "md") {
  return `inline-flex shrink-0 items-center justify-center rounded-full border transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 active:scale-95 ${TAMANHOS[tamanho]}`;
}

export const CORES_NEUTRAS: Record<VarianteBotao, string> = {
  normal: "border-white/12 bg-white/[.05] text-white/75 hover:border-violet-400/50 hover:bg-violet-500/15 hover:text-violet-100",
  capa: "border-white/20 bg-black/55 text-white/85 backdrop-blur-md hover:border-violet-300/60 hover:bg-violet-600/80 hover:text-white",
};

export function classeBotaoIcone(tamanho: TamanhoBotao = "md", variante: VarianteBotao = "normal") {
  return `${baseBotaoIcone(tamanho)} ${CORES_NEUTRAS[variante]}`;
}

/** Botão principal das páginas de álbum, artista e música ("Avaliar..."). */
export const botaoPrimarioHero =
  "inline-flex h-11 items-center justify-center rounded-full bg-violet-600 px-6 text-sm font-semibold text-white shadow-lg shadow-violet-950/40 transition hover:bg-violet-500 active:scale-[.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300";

type PropsIcone = { className?: string };
const traco = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export function IconeCompartilhar({ className = "h-5 w-5" }: PropsIcone) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...traco}>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.7 10.6 6.6-4.2M8.7 13.4l6.6 4.2" />
    </svg>
  );
}

export function IconeEstrela({ preenchida = false, className = "h-5 w-5" }: PropsIcone & { preenchida?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...traco} fill={preenchida ? "currentColor" : "none"}>
      <path d="m12 3 2.7 5.7 6.2.8-4.6 4.3 1.2 6.2L12 17l-5.5 3 1.2-6.2L3.1 9.5l6.2-.8z" />
    </svg>
  );
}

export function IconeMais({ className = "h-5 w-5" }: PropsIcone) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...traco}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function IconeLixeira({ className = "h-4 w-4" }: PropsIcone) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...traco}>
      <path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5" />
    </svg>
  );
}

export function IconeLista({ className = "h-4 w-4" }: PropsIcone) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...traco}>
      <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
    </svg>
  );
}

export function IconeCheck({ className = "h-4 w-4" }: PropsIcone) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...traco}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

export function IconeSetaBaixo({ className = "h-4 w-4" }: PropsIcone) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...traco}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function IconeCarregando({ className = "h-4 w-4" }: PropsIcone) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} animate-spin`} aria-hidden="true" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="2.4" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
