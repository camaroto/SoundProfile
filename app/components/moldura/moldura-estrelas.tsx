// app/components/moldura/moldura-estrelas.tsx
// Mesmas medidas do template SoundProfileFrame.java: 2172 x 724.
// Banner, foto e desenhos escalam juntos, então o encaixe vale em qualquer tela.
import type { ReactNode } from "react";

const W = 2172;
const H = 724;
const FOTO = { x: 126, y: 411, w: 254, h: 251 };
const CX = FOTO.x + FOTO.w / 2;
const CY = FOTO.y + FOTO.h / 2;

const pct = (v: number, total: number) => `${(v / total) * 100}%`;

// Colagem de estrelas em estilo adesivo, em toda a borda.

/** Estrela de 5 pontas com raio externo 50; "m" controla o quanto ela é gordinha. */
const estrela = (m: number) =>
  "M" +
  Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 ? m : 50;
    return `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
  }).join(" L") +
  " Z";

type Estilo = { fundo: string; borda: string; m: number; extra?: "espiral" | "furo" | "interna" | "mini" };

const ESTILOS: Estilo[] = [
  { fundo: "url(#pe-ouro)", borda: "#92600a", m: 24 },
  { fundo: "url(#pe-prata)", borda: "#6b7280", m: 22 },
  { fundo: "url(#pe-glitter-vermelho)", borda: "#7f1d1d", m: 21 },
  { fundo: "url(#pe-listras)", borda: "#111111", m: 20 },
  { fundo: "#fdba74", borda: "#9a3412", m: 27, extra: "espiral" },
  { fundo: "url(#pe-azul)", borda: "#e5e7eb", m: 22 },
  { fundo: "#111114", borda: "#f5f5f4", m: 21, extra: "interna" },
  { fundo: "url(#pe-pontos)", borda: "#18181b", m: 23 },
  { fundo: "url(#pe-lilas)", borda: "#3b2f80", m: 29, extra: "espiral" },
  { fundo: "#fef3c7", borda: "#b45309", m: 25 },
  { fundo: "url(#pe-glitter-prata)", borda: "#4b5563", m: 22 },
  { fundo: "url(#pe-ambar)", borda: "#7c2d12", m: 31, extra: "furo" },
  { fundo: "url(#pe-tecido)", borda: "#78716c", m: 23, extra: "mini" },
  { fundo: "#f8fafc", borda: "#1d4ed8", m: 20, extra: "interna" },
];

type Adesivo = { x: number; y: number; r: number; g: number; i: number };

// Sorteio fixo (sem Math.random), para o servidor e o navegador desenharem igual.
const sorteio = (n: number) => ((n * 7919 + 1301) % 997) / 997;

/** Distribui estrelas pelas quatro bordas, a uma distância "fundo" da beirada. */
function volta(passo: number, fundo: number, rMin: number, rMax: number, semente: number): Adesivo[] {
  const pontos: [number, number][] = [];
  const nx = Math.round((W - 2 * fundo) / passo);
  const ny = Math.round((H - 2 * fundo) / passo);
  for (let i = 0; i <= nx; i++) {
    const x = fundo + (i * (W - 2 * fundo)) / nx;
    pontos.push([x, fundo], [x, H - fundo]);
  }
  for (let i = 1; i < ny; i++) {
    const y = fundo + (i * (H - 2 * fundo)) / ny;
    pontos.push([fundo, y], [W - fundo, y]);
  }
  return pontos.map(([x, y], k) => {
    const n = k + semente;
    return { x: Math.round(x), y: Math.round(y), r: Math.round(rMin + sorteio(n) * (rMax - rMin)), g: Math.round(sorteio(n + 41) * 72 - 36), i: ((n * n * 31 + n * 17 + 7) % 101) % ESTILOS.length };
  });
}

/** Centro (253, 536.5): estrelas por fora da abertura da foto. */
const NA_FOTO: Adesivo[] = [[200, 30, 0], [224, 22, 1], [248, 26, 2], [180, 22, 5], [20, 32, 4], [44, 23, 6], [66, 27, 9], [332, 22, 8]].map(([graus, r, i]) => {
  const d = 128 + r;
  const rad = (graus * Math.PI) / 180;
  return { x: Math.round(CX + Math.cos(rad) * d), y: Math.round(Math.min(CY + Math.sin(rad) * d, H - r)), r, g: (graus % 50) - 25, i };
});

const BORDA = [...volta(66, 26, 26, 36, 3), ...volta(98, 50, 30, 48, 17)];

function Estrela({ x, y, r, g, i, n }: Adesivo & { n: number }) {
  const e = ESTILOS[i];
  const forma = estrela(e.m);
  return (
    <g transform={`translate(${x} ${y}) rotate(${g}) scale(${r / 50})`}>
      <g className={n % 3 === 0 ? "pe-balanco" : n % 7 === 1 ? "pe-brilha" : undefined} style={{ animationDelay: `-${n % 11 * 0.37}s` }}>
        <path d={forma} fill="#000" opacity=".35" transform="translate(5 7)" />
        <path d={forma} fill={e.fundo} stroke={e.borda} strokeWidth="5" strokeLinejoin="round" />
        {e.extra === "espiral" && (
          <path d="M0 0 C5 -3 8 5 2 8 C-7 12 -13 -1 -6 -9 C3 -18 18 -9 15 5" fill="none" stroke={e.borda} strokeWidth="3.5" strokeLinecap="round" />
        )}
        {e.extra === "furo" && <circle r="10" fill="#fef3c7" stroke="#b45309" strokeWidth="6" />}
        {e.extra === "interna" && <path d={forma} fill="none" stroke={e.borda} strokeWidth="5" transform="scale(.55)" />}
        {e.extra === "mini" &&
          [[0, -17], [16, -3], [10, 17], [-10, 17], [-16, -3]].map(([cx, cy]) => (
            <path key={`${cx}${cy}`} d={forma} fill="#1e3a8a" transform={`translate(${cx} ${cy}) scale(.13)`} />
          ))}
        {/* reflexo */}
        <path d="M-8 -16 L0 -40 L4 -28 Z" fill="#fff" opacity=".55" />
      </g>
    </g>
  );
}

const CSS = `
.pe-balanco{animation:pe-balanco 3.5s ease-in-out infinite}
.pe-brilha{animation:pe-brilha 2.2s ease-in-out infinite}
@keyframes pe-balanco{0%,100%{transform:rotate(-9deg)}50%{transform:rotate(9deg)}}
@keyframes pe-brilha{50%{transform:scale(1.14);filter:brightness(1.45)}}
@media (prefers-reduced-motion:reduce){.pe-balanco,.pe-brilha{animation:none}}
`;

type Props = {
  nome: string;
  banner?: string | null;
  avatar?: string | null;
  /** Balão de fala (opcional), posicionado acima da foto. */
  balao?: ReactNode;
  bannerPosicao?: string;
  bannerZoom?: number;
};

export default function PalcoEstrelas({ nome, banner, avatar, balao, bannerPosicao, bannerZoom }: Props) {
  return (
    <div className="relative w-full" style={{ aspectRatio: `${W} / ${H}` }}>
      {/* Banner: preenche o quadro sem distorcer (recorta as sobras) */}
      <div className="absolute inset-0 overflow-hidden rounded-[1.4%/4.2%] bg-gradient-to-br from-violet-950 via-[#171020] to-fuchsia-950">
        {banner && <img src={banner} alt={`Banner de ${nome}`} className="h-full w-full object-cover" style={{ objectPosition: bannerPosicao ?? "50% 50%", transform: `scale(${(bannerZoom ?? 100) / 100})` }} />}
      </div>

      {/* Foto: exatamente na abertura do template */}
      <div
        className="absolute flex items-center justify-center overflow-hidden rounded-full bg-[#171020]"
        style={{ left: pct(FOTO.x, W), top: pct(FOTO.y, H), width: pct(FOTO.w, W), height: pct(FOTO.h, H) }}
      >
        {avatar ? (
          <img src={avatar} alt={`Avatar de ${nome}`} className="h-full w-full object-cover" />
        ) : (
          <span role="img" aria-label={`Avatar de ${nome}`} className="text-2xl font-semibold text-violet-300 sm:text-5xl">
            {nome[0].toUpperCase()}
          </span>
        )}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
        <style>{CSS}</style>
        <defs>
          <linearGradient id="pe-ouro" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fde68a" />
            <stop offset=".5" stopColor="#eab308" />
            <stop offset="1" stopColor="#a16207" />
          </linearGradient>
          <linearGradient id="pe-prata" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset=".5" stopColor="#cbd5e1" />
            <stop offset="1" stopColor="#64748b" />
          </linearGradient>
          <linearGradient id="pe-azul" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#93c5fd" />
            <stop offset=".5" stopColor="#2563eb" />
            <stop offset="1" stopColor="#1e3a8a" />
          </linearGradient>
          <linearGradient id="pe-lilas" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#c4b5fd" />
            <stop offset=".5" stopColor="#7c6fd6" />
            <stop offset="1" stopColor="#4338ca" />
          </linearGradient>
          <linearGradient id="pe-ambar" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fef3c7" />
            <stop offset=".5" stopColor="#f59e0b" />
            <stop offset="1" stopColor="#92400e" />
          </linearGradient>
          <pattern id="pe-glitter-vermelho" width="14" height="14" patternUnits="userSpaceOnUse">
            <rect width="14" height="14" fill="#b91c1c" /><path d="M2 3h3v3H2zM9 8h3v3H9z" fill="#f87171" /><path d="M8 1h3v3H8zM3 10h3v3H3z" fill="#7f1d1d" />
          </pattern>
          <pattern id="pe-glitter-prata" width="14" height="14" patternUnits="userSpaceOnUse">
            <rect width="14" height="14" fill="#9ca3af" /><path d="M2 3h3v3H2zM9 8h3v3H9z" fill="#f9fafb" /><path d="M8 1h3v3H8zM3 10h3v3H3z" fill="#4b5563" />
          </pattern>
          <pattern id="pe-listras" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <rect width="12" height="12" fill="#f5f5f4" /><rect width="6" height="12" fill="#18181b" />
          </pattern>
          <pattern id="pe-pontos" width="10" height="10" patternUnits="userSpaceOnUse">
            <rect width="10" height="10" fill="#f5f5f4" /><circle cx="5" cy="5" r="2.6" fill="#18181b" />
          </pattern>
          <pattern id="pe-tecido" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="#d6d3d1" /><path d="M0 4h8M4 0v8" stroke="#a8a29e" strokeWidth="1.5" />
          </pattern>
          {/* mantém a abertura da foto livre */}
          <mask id="pe-fora-da-foto" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
            <rect width={W} height={H} fill="#fff" />
            <circle cx={CX} cy={CY} r="128" fill="#000" />
          </mask>
        </defs>

        {/* faixa azul-noite atrás das estrelas */}
        <g mask="url(#pe-fora-da-foto)">
          <rect x="30" y="30" width={W - 60} height={H - 60} rx="26" fill="none" stroke="#0b1a45" strokeWidth="60" />
          {BORDA.map((a, n) => <Estrela key={n} n={n} {...a} />)}
        </g>

        {/* anel da foto */}
        <circle cx={CX} cy={CY} r="134" fill="none" stroke="#0b1a45" strokeWidth="13" />
        <circle cx={CX} cy={CY} r="141" fill="none" stroke="#e5e7eb" strokeWidth="3" />
        {NA_FOTO.map((a, n) => <Estrela key={n} n={n} {...a} />)}
      </svg>

      {balao && (
        <div className="absolute" style={{ left: pct(FOTO.x + FOTO.w * 0.8, W), top: pct(FOTO.y, H) }}>
          {balao}
        </div>
      )}
    </div>
  );
}
