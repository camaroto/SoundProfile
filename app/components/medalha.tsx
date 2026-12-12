import { useId } from "react";

export type PosicaoMedalha = 1 | 2 | 3;

export function medalhaDaPosicao(posicao: number): PosicaoMedalha | null {
  return posicao === 1 || posicao === 2 || posicao === 3 ? posicao : null;
}

const METAIS = {
  1: {
    nome: "ouro",
    aro: ["#fff6bf", "#f7c948", "#a86a00"],
    disco: ["#ffe98a", "#f2b91f", "#c98a08"],
    numero: ["#8a5300", "#5c3500"],
    brilho: "#fff7cc",
  },
  2: {
    nome: "prata",
    aro: ["#ffffff", "#cdd3df", "#6c7486"],
    disco: ["#f6f8fb", "#bcc4d2", "#8f98aa"],
    numero: ["#566074", "#343c4c"],
    brilho: "#ffffff",
  },
  3: {
    nome: "bronze",
    aro: ["#ffdcb5", "#d38b4b", "#7a3f12"],
    disco: ["#f3b987", "#c47630", "#9a5320"],
    numero: ["#6a3410", "#44200a"],
    brilho: "#ffe6cf",
  },
} as const;

/**
 * Medalha de pódio (ouro, prata ou bronze) em SVG: fita, aro com relevo, disco metálico,
 * número em baixo-relevo e um brilho que passa de tempos em tempos.
 */
export function Medalha({
  posicao,
  tamanho = 48,
  animada = true,
  className,
}: {
  posicao: PosicaoMedalha;
  tamanho?: number;
  animada?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const m = METAIS[posicao];
  const id = (nome: string) => `${nome}-${uid}`;
  const rotulo = `Medalha de ${m.nome}: ${posicao}º lugar`;

  return (
    <svg
      role="img"
      aria-label={rotulo}
      viewBox="0 0 64 82"
      width={tamanho}
      height={(tamanho * 82) / 64}
      className={className}
      style={{ filter: "drop-shadow(0 6px 10px rgba(0,0,0,.45))" }}
    >
      <title>{rotulo}</title>
      <defs>
        <linearGradient id={id("fita")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a78bfa" />
          <stop offset="1" stopColor="#5b21b6" />
        </linearGradient>
        <linearGradient id={id("aro")} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0" stopColor={m.aro[0]} />
          <stop offset="0.5" stopColor={m.aro[1]} />
          <stop offset="1" stopColor={m.aro[2]} />
        </linearGradient>
        <radialGradient id={id("disco")} cx="0.35" cy="0.3" r="0.9">
          <stop offset="0" stopColor={m.disco[0]} />
          <stop offset="0.55" stopColor={m.disco[1]} />
          <stop offset="1" stopColor={m.disco[2]} />
        </radialGradient>
        <linearGradient id={id("numero")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={m.numero[0]} />
          <stop offset="1" stopColor={m.numero[1]} />
        </linearGradient>
        <linearGradient id={id("faixa")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={m.brilho} stopOpacity="0" />
          <stop offset="0.5" stopColor={m.brilho} stopOpacity="0.85" />
          <stop offset="1" stopColor={m.brilho} stopOpacity="0" />
        </linearGradient>
        <clipPath id={id("recorte")}>
          <circle cx="32" cy="51" r="25" />
        </clipPath>
      </defs>

      {/* fita: duas tiras que se cruzam no topo, sem frestas */}
      <path d="M13 2h22l5 31-14 5z" fill={`url(#${id("fita")})`} />
      <path d="M51 2H29l-5 31 14 5z" fill={`url(#${id("fita")})`} opacity="0.86" />
      <path d="M29 2h6l-1.5 14h-3z" fill="#ffffff" opacity="0.14" />

      {/* aro e disco */}
      <circle cx="32" cy="51" r="26" fill={`url(#${id("aro")})`} />
      <circle cx="32" cy="51" r="26" fill="none" stroke="#000" strokeOpacity="0.22" strokeWidth="1" />
      <circle cx="32" cy="51" r="21" fill={`url(#${id("disco")})`} />
      <circle cx="32" cy="51" r="21" fill="none" stroke={m.aro[0]} strokeOpacity="0.7" strokeWidth="1" />
      <circle cx="32" cy="51" r="23.6" fill="none" stroke="#000" strokeOpacity="0.14" strokeWidth="0.8" strokeDasharray="1.6 2.6" />

      {/* número em baixo-relevo */}
      <text x="32" y="61" textAnchor="middle" fontSize="30" fontWeight="900" fontFamily="Georgia, 'Times New Roman', serif" fill="#fff" fillOpacity="0.55" transform="translate(0 0.9)">
        {posicao}
      </text>
      <text x="32" y="61" textAnchor="middle" fontSize="30" fontWeight="900" fontFamily="Georgia, 'Times New Roman', serif" fill={`url(#${id("numero")})`}>
        {posicao}
      </text>

      {/* reflexo fixo + brilho que passa */}
      <path d="M12 44c4-14 18-22 32-18-12 0-22 7-27 20z" fill="#fff" opacity="0.38" />
      {animada && (
        <g clipPath={`url(#${id("recorte")})`}>
          <rect x="-24" y="20" width="16" height="64" fill={`url(#${id("faixa")})`} transform="rotate(20 32 51)">
            <animateTransform attributeName="transform" type="translate" values="0 0; 0 0; 96 0" keyTimes="0; 0.6; 1" dur="5s" repeatCount="indefinite" additive="sum" />
          </rect>
        </g>
      )}
    </svg>
  );
}

/** Classes de cada degrau do pódio, para os cartões combinarem com a medalha. */
export const TEMA_PODIO = {
  1: {
    cartao: "border-amber-300/45 bg-gradient-to-br from-amber-300/[.16] via-amber-200/[.05] to-transparent shadow-[0_0_44px_-14px_rgba(251,191,36,.55)]",
    brilho: "bg-amber-300/35",
    numero: "from-amber-50 via-amber-200 to-amber-500",
    barra: "from-amber-200 to-amber-500",
    anel: "ring-2 ring-amber-300/80",
    texto: "text-amber-200",
    chip: "border-amber-300/35 bg-amber-300/10 text-amber-100",
  },
  2: {
    cartao: "border-slate-200/40 bg-gradient-to-br from-slate-200/[.13] via-slate-100/[.04] to-transparent shadow-[0_0_40px_-16px_rgba(226,232,240,.5)]",
    brilho: "bg-slate-200/30",
    numero: "from-white via-slate-200 to-slate-400",
    barra: "from-slate-100 to-slate-400",
    anel: "ring-2 ring-slate-200/75",
    texto: "text-slate-200",
    chip: "border-slate-200/35 bg-slate-200/10 text-slate-100",
  },
  3: {
    cartao: "border-orange-400/45 bg-gradient-to-br from-orange-400/[.15] via-orange-300/[.045] to-transparent shadow-[0_0_40px_-16px_rgba(251,146,60,.5)]",
    brilho: "bg-orange-400/30",
    numero: "from-orange-100 via-orange-300 to-orange-600",
    barra: "from-orange-200 to-orange-500",
    anel: "ring-2 ring-orange-300/75",
    texto: "text-orange-200",
    chip: "border-orange-300/35 bg-orange-300/10 text-orange-100",
  },
} as const;
