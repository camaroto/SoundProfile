// app/components/moldura/moldura-gotica.tsx
// Mesmas medidas do template SoundProfileFrame.java: 2172 x 724.
// Banner, foto e desenhos escalam juntos, então o encaixe vale em qualquer tela.
import type { ReactNode } from "react";

const W = 2172;
const H = 724;
const FOTO = { x: 126, y: 411, w: 254, h: 251 };
const CX = FOTO.x + FOTO.w / 2;
const CY = FOTO.y + FOTO.h / 2;

const pct = (v: number, total: number) => `${(v / total) * 100}%`;

// Moldura gótica em preto e branco, com traço de gravura.
const TINTA = "#0b0b0d";
const OSSO = "#ece8df";

type Ramo = { d: string; w: number };

/** Galhos secos: cada ramo se divide em outros menores (sempre igual, sem Math.random). */
function galhos(x: number, y: number, ang: number, tam: number, w: number, nivel: number, semente = 1): Ramo[] {
  const torto = (((semente * 73) % 11) - 5) * 3.2;
  const rad = (ang * Math.PI) / 180;
  const fx = x + Math.cos(rad) * tam;
  const fy = y + Math.sin(rad) * tam;
  const mx = (x + fx) / 2 - Math.sin(rad) * torto;
  const my = (y + fy) / 2 + Math.cos(rad) * torto;
  const ramo = { d: `M${x.toFixed(1)} ${y.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${fx.toFixed(1)} ${fy.toFixed(1)}`, w };
  if (!nivel) return [ramo];
  return [
    ramo,
    ...galhos(fx, fy, ang - 24 - (semente % 3) * 6, tam * 0.74, w * 0.62, nivel - 1, semente * 2 + 1),
    ...galhos(fx, fy, ang + 28 + (semente % 4) * 5, tam * 0.66, w * 0.55, nivel - 1, semente * 3 + 2),
  ];
}

const ARVORE = [
  ...galhos(W - 40, 250, 232, 120, 30, 4, 2),
  ...galhos(W - 150, 118, 182, 130, 17, 4, 5),
  ...galhos(W - 40, 250, 262, 90, 18, 3, 7),
  ...galhos(40, 150, -18, 105, 18, 3, 4),
];

function Galhos() {
  return (
    <g fill="none" strokeLinecap="round">
      {ARVORE.map((r, i) => <path key={`c${i}`} d={r.d} stroke={OSSO} strokeWidth={r.w + 5} />)}
      {ARVORE.map((r, i) => <path key={`t${i}`} d={r.d} stroke={TINTA} strokeWidth={r.w} />)}
      {ARVORE.filter((r) => r.w > 9).map((r, i) => <path key={`h${i}`} d={r.d} stroke={OSSO} strokeWidth="1.5" strokeDasharray="14 11" opacity=".7" />)}
    </g>
  );
}

const Corvo = () => (
  <g fill={TINTA} stroke={OSSO} strokeWidth="3" strokeLinejoin="round">
    <path d="M-12 22 V40 M10 22 V40 M-20 40 H-4 M2 40 H18" fill="none" />
    <path d="M-34 2 C-30 -20 -8 -26 6 -18 C6 -34 22 -44 36 -36 L66 -28 L38 -20 C38 0 26 22 2 26 C-14 28 -28 20 -34 12 L-86 36 L-70 14 L-92 12 Z" />
    <path d="M-30 4 C-12 -8 12 -4 20 8 C2 14 -16 18 -46 22 Z" strokeWidth="2" />
    <circle cx="26" cy="-30" r="4" fill={OSSO} stroke="none" />
  </g>
);

const Morcego = () => (
  <path
    d="M0 -6 L5 -16 L8 -6 C20 -14 34 -22 54 -18 C46 -12 44 -4 46 6 C38 0 30 2 28 10 C22 4 14 6 10 14 C6 8 3 8 0 14 C-3 8 -6 8 -10 14 C-14 6 -22 4 -28 10 C-30 2 -38 0 -46 6 C-44 -4 -46 -12 -54 -18 C-34 -22 -20 -14 -8 -6 L-5 -16 Z"
    fill={TINTA} stroke={OSSO} strokeWidth="2.5" strokeLinejoin="round"
  />
);

/** Janela ogival: arco pontudo com divisórias. */
const Janela = ({ x, y, l, a }: { x: number; y: number; l: number; a: number }) => (
  <g transform={`translate(${x} ${y})`} fill="none" stroke={OSSO} strokeWidth="3">
    <path d={`M0 ${a} V${l * 0.7} Q0 ${l * 0.2} ${l / 2} 0 Q${l} ${l * 0.2} ${l} ${l * 0.7} V${a} Z`} fill="#2a2a30" />
    <path d={`M${l / 2} ${l * 0.45} V${a} M0 ${a * 0.65} H${l}`} strokeWidth="2" />
    <circle cx={l / 2} cy={l * 0.34} r={l * 0.13} strokeWidth="2" />
  </g>
);

/** Ruínas de catedral, apoiadas na borda de baixo. */
function Ruinas() {
  const tijolos = Array.from({ length: 60 }, (_, i) => ({ x: 1704 + (i % 10) * 43 + (Math.floor(i / 10) % 2) * 20, y: 560 + Math.floor(i / 10) * 24 }));
  return (
    <g strokeLinejoin="round">
      <path
        d="M1650 706 L1668 650 L1696 662 L1700 566 L1726 548 L1744 580 L1766 556 L1790 590 L1830 584 V500 L1822 492 L1852 400 L1862 370 L1872 400 L1902 492 L1894 500 V566 L1930 540 L1952 566 L1976 520 V430 L1966 420 L2004 306 L2016 268 L2028 306 L2066 420 L2056 430 V470 L2090 446 L2146 486 V706 Z"
        fill={TINTA} stroke={OSSO} strokeWidth="4"
      />
      <g stroke={OSSO} strokeWidth="1.6" opacity=".45">
        {tijolos.map((t) => <path key={`${t.x}-${t.y}`} d={`M${t.x} ${t.y} h28 m-14 0 v12`} fill="none" />)}
      </g>
      <path d="M2016 268 V232 M2002 246 H2030 M1862 370 V342 M1850 354 H1874" stroke={OSSO} strokeWidth="5" />
      <Janela x={1840} y={510} l={44} a={130} />
      <Janela x={1988} y={440} l={56} a={170} />
      <Janela x={1722} y={602} l={36} a={86} />
      <Janela x={2086} y={540} l={38} a={120} />
      <path d="M1990 620 l14 22 l-8 18 l16 40 M1790 590 l-6 34 l12 16 l-10 36" fill="none" stroke={OSSO} strokeWidth="2" />
    </g>
  );
}

const Vela = ({ x, a, atraso }: { x: number; a: number; atraso: number }) => (
  <g transform={`translate(${x} ${H - 34})`} stroke={TINTA} strokeWidth="3">
    <circle className="pg-brilho" cy={-a - 20} r="30" fill={OSSO} stroke="none" opacity=".22" style={{ animationDelay: `-${atraso}s` }} />
    <path d={`M-13 0 V${-a} q7 6 13 0 q6 8 13 0 V0 Z`} fill={OSSO} />
    <path d={`M-6 ${-a + 6} v18 M7 ${-a + 8} v30`} fill="none" strokeWidth="2" />
    <path className="pg-chama" d={`M0 ${-a - 4} C-12 ${-a - 14} -4 ${-a - 28} 0 ${-a - 40} C4 ${-a - 28} 12 ${-a - 14} 0 ${-a - 4} Z`} fill="#fff" style={{ animationDelay: `-${atraso}s` }} />
  </g>
);

const CSS = `
.pg-voo{animation:pg-voo 4s ease-in-out infinite}
.pg-asa{animation:pg-asa .45s ease-in-out infinite alternate}
.pg-chama{transform-box:fill-box;transform-origin:bottom;animation:pg-chama .5s ease-in-out infinite alternate}
.pg-brilho{animation:pg-brilho 1.7s ease-in-out infinite}
@keyframes pg-voo{50%{transform:translate(14px,-12px)}}
@keyframes pg-asa{to{transform:scaleY(.45)}}
@keyframes pg-chama{from{transform:scale(.8,.9) skewX(-6deg)}to{transform:scale(1.05,1.12) skewX(6deg)}}
@keyframes pg-brilho{50%{opacity:.08}}
@media (prefers-reduced-motion:reduce){.pg-voo,.pg-asa,.pg-chama,.pg-brilho{animation:none}}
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

export default function PalcoGotico({ nome, banner, avatar, balao, bannerPosicao, bannerZoom }: Props) {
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
          {/* ornamento repetido da borda */}
          <pattern id="pg-ornato" width="34" height="34" patternUnits="userSpaceOnUse" x="0" y="0">
            <rect width="34" height="34" fill={TINTA} />
            <g fill={OSSO}>
              <path d="M17 4 Q22 12 17 15 Q12 12 17 4 Z M17 30 Q22 22 17 19 Q12 22 17 30 Z M4 17 Q12 12 15 17 Q12 22 4 17 Z M30 17 Q22 12 19 17 Q22 22 30 17 Z" />
              <circle cx="17" cy="17" r="2" />
              <circle cx="0" cy="0" r="4" />
              <circle cx="34" cy="0" r="4" />
              <circle cx="0" cy="34" r="4" />
              <circle cx="34" cy="34" r="4" />
            </g>
          </pattern>
          <mask id="pg-fora-da-foto" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
            <rect width={W} height={H} fill="#fff" />
            <circle cx={CX} cy={CY} r="128" fill="#000" />
          </mask>
        </defs>

        <g mask="url(#pg-fora-da-foto)">
          {/* borda ornamentada com filetes */}
          <path fillRule="evenodd" fill="url(#pg-ornato)" d={`M0 0 H${W} V${H} H0 Z M34 34 V${H - 34} H${W - 34} V34 Z`} />
          <rect x="3" y="3" width={W - 6} height={H - 6} fill="none" stroke={OSSO} strokeWidth="3" />
          <rect x="35" y="35" width={W - 70} height={H - 70} fill="none" stroke={TINTA} strokeWidth="7" />
          <rect x="41" y="41" width={W - 82} height={H - 82} fill="none" stroke={OSSO} strokeWidth="2.5" />

          {/* lua minguante */}
          <path d="M1650 62 A52 52 0 1 0 1712 138 A42 42 0 1 1 1650 62 Z" fill={OSSO} stroke={TINTA} strokeWidth="4" />

          <Ruinas />
          <Galhos />
          <g transform="translate(1905 100) scale(-1 1)"><Corvo /></g>

          {[[420, 105, 1], [545, 78, 0.7], [1560, 125, 0.85], [1755, 195, 0.6]].map(([x, y, e], i) => (
            <g key={x} transform={`translate(${x} ${y}) scale(${e})`}>
              <g className="pg-voo" style={{ animationDelay: `-${i * 0.9}s` }}>
                <g className="pg-asa" style={{ animationDelay: `-${i * 0.13}s` }}><Morcego /></g>
              </g>
            </g>
          ))}

          <Vela x={440} a={74} atraso={0} />
          <Vela x={476} a={112} atraso={0.4} />
          <Vela x={514} a={52} atraso={0.8} />
        </g>

        {/* anel da foto, com pontas góticas */}
        <circle cx={CX} cy={CY} r="136" fill="none" stroke={TINTA} strokeWidth="18" />
        <circle cx={CX} cy={CY} r="129" fill="none" stroke={OSSO} strokeWidth="2.5" />
        <circle cx={CX} cy={CY} r="143" fill="none" stroke={OSSO} strokeWidth="3" />
        <circle cx={CX} cy={CY} r="136" fill="none" stroke={OSSO} strokeWidth="6" strokeLinecap="round" strokeDasharray="1 19.4" />
        {[180, 225, 270, 315, 0].map((a) => (
          <path key={a} d="M143 -10 Q156 -4 172 0 Q156 4 143 10 Z" transform={`translate(${CX} ${CY}) rotate(${a})`} fill={TINTA} stroke={OSSO} strokeWidth="2.5" />
        ))}
      </svg>

      {balao && (
        <div className="absolute" style={{ left: pct(FOTO.x + FOTO.w * 0.8, W), top: pct(FOTO.y, H) }}>
          {balao}
        </div>
      )}
    </div>
  );
}
