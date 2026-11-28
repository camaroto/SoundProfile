// app/components/moldura/moldura-sakura.tsx
// Mesmas medidas do template SoundProfileFrame.java: 2172 x 724.
// Banner, foto e desenhos escalam juntos, então o encaixe vale em qualquer tela.
import type { ReactNode } from "react";

const W = 2172;
const H = 724;
const FOTO = { x: 126, y: 411, w: 254, h: 251 };
const CX = FOTO.x + FOTO.w / 2;
const CY = FOTO.y + FOTO.h / 2;

const pct = (v: number, total: number) => `${(v / total) * 100}%`;

// Galhos de cerejeira nos cantos e pétalas caindo pelas laterais.
const PETALA = "M0 0 C-16 -10 -22 -34 -9 -44 L0 -37 L9 -44 C22 -34 16 -10 0 0 Z";

function Flor({ x, y, e = 1, g = 0 }: { x: number; y: number; e?: number; g?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${g}) scale(${e})`}>
      {[0, 72, 144, 216, 288].map((a) => <path key={a} d={PETALA} transform={`rotate(${a})`} fill="url(#ps-petala)" stroke="#db2777" strokeWidth="1.5" />)}
      {[36, 108, 180, 252, 324].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <line y2="-17" stroke="#be185d" strokeWidth="1.8" />
          <circle cy="-18" r="2.8" fill="#fde047" />
        </g>
      ))}
      <circle r="6" fill="#be185d" />
    </g>
  );
}

/** Galho do canto superior esquerdo; o outro lado é espelhado. */
function Galho() {
  return (
    <g>
      <g fill="none" stroke="#5b3326" strokeLinecap="round">
        <path d="M16 96 C130 78 190 120 300 88 S450 40 560 62" strokeWidth="17" />
        <path d="M140 94 C160 140 146 180 100 214 M296 90 C340 120 380 126 420 160 M410 60 C440 44 456 34 492 30" strokeWidth="9" />
      </g>
      <g className="ps-balanco">
        <Flor x={70} y={76} e={1.25} />
        <Flor x={142} y={106} e={0.9} g={30} />
        <Flor x={102} y={212} e={1} g={12} />
        <Flor x={148} y={165} e={0.65} g={40} />
        <Flor x={238} y={96} e={1.15} g={-14} />
        <Flor x={310} y={70} e={0.75} g={20} />
        <Flor x={422} y={160} e={0.95} g={50} />
        <Flor x={368} y={130} e={0.6} />
        <Flor x={492} y={34} e={0.7} g={8} />
        <Flor x={558} y={64} e={0.95} g={-30} />
      </g>
      {[[186, 108], [452, 52], [74, 232], [338, 118]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="9" fill="#f472b6" stroke="#9d174d" strokeWidth="2" />)}
    </g>
  );
}

// Posições fixas (nada de Math.random, para o servidor e o navegador desenharem igual).
const PETALAS = [60, 130, 215, 300, 390, 470, 555, 1600, 1690, 1775, 1860, 1945, 2030, 2110].map((x, i) => ({
  x,
  dur: 7 + ((i * 3) % 5),
  atraso: (i * 2.3) % 9,
  e: 0.65 + ((i * 7) % 5) * 0.1,
}));

const CSS = `
.ps-cai{animation:ps-cai linear infinite}
.ps-gira{animation:ps-gira 3s ease-in-out infinite alternate}
.ps-balanco{animation:ps-balanco 4s ease-in-out infinite}
.ps-neon{animation:ps-neon 3s ease-in-out infinite}
@keyframes ps-cai{from{transform:translate(0,-60px)}to{transform:translate(90px,790px)}}
@keyframes ps-gira{from{transform:rotate(-60deg) scaleX(1)}to{transform:rotate(70deg) scaleX(.35)}}
@keyframes ps-balanco{50%{transform:translateY(5px)}}
@keyframes ps-neon{50%{opacity:.08}}
@media (prefers-reduced-motion:reduce){.ps-cai,.ps-gira,.ps-balanco,.ps-neon{animation:none}.ps-cai{display:none}}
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

export default function PalcoSakura({ nome, banner, avatar, balao, bannerPosicao, bannerZoom }: Props) {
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
          <linearGradient id="ps-borda" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={W} y2={H}>
            <stop offset="0" stopColor="#f9a8d4" />
            <stop offset=".35" stopColor="#ec4899" />
            <stop offset=".65" stopColor="#c084fc" />
            <stop offset="1" stopColor="#f9a8d4" />
          </linearGradient>
          <radialGradient id="ps-petala" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="44">
            <stop offset="0" stopColor="#f472b6" />
            <stop offset=".55" stopColor="#fbcfe8" />
            <stop offset="1" stopColor="#fff1f7" />
          </radialGradient>
          {/* recorta a abertura da foto: as pétalas não passam por cima do rosto */}
          <mask id="ps-fora-da-foto" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
            <rect width={W} height={H} fill="#fff" />
            <circle cx={CX} cy={CY} r="130" fill="#000" />
          </mask>
        </defs>

        <rect className="ps-neon" x="14" y="14" width={W - 28} height={H - 28} rx="26" fill="none" stroke="url(#ps-borda)" strokeWidth="28" opacity=".3" />
        <rect x="9" y="9" width={W - 18} height={H - 18} rx="30" fill="none" stroke="url(#ps-borda)" strokeWidth="14" />
        <rect x="22" y="22" width={W - 44} height={H - 44} rx="18" fill="none" stroke="#fff1f7" strokeWidth="3" opacity=".8" />

        <Galho />
        <g transform={`translate(${W} 0) scale(-1 1)`}><Galho /></g>
        <g transform={`translate(${W} ${H}) scale(-.8 -.8)`}><Galho /></g>

        {/* anel da foto */}
        <circle cx={CX} cy={CY} r="134" fill="none" stroke="url(#ps-borda)" strokeWidth="11" />
        <circle cx={CX} cy={CY} r="143" fill="none" stroke="#fff1f7" strokeWidth="2.5" />
        <Flor x={126} y={430} e={0.85} />
        <Flor x={111} y={482} e={0.55} g={25} />
        <Flor x={179} y={403} e={0.55} g={-20} />
        <Flor x={378} y={649} e={0.9} g={36} />
        <Flor x={395} y={591} e={0.55} />
        <Flor x={320} y={673} e={0.55} g={15} />

        <g mask="url(#ps-fora-da-foto)">
          {PETALAS.map((p) => (
            <g key={p.x} transform={`translate(${p.x} 0)`}>
              <g className="ps-cai" style={{ animationDuration: `${p.dur}s`, animationDelay: `-${p.atraso}s` }}>
                <g className="ps-gira" style={{ animationDelay: `-${p.atraso / 2}s` }}>
                  <path d={PETALA} transform={`scale(${p.e})`} fill="#fbcfe8" stroke="#ec4899" strokeWidth="2" />
                </g>
              </g>
            </g>
          ))}
        </g>
      </svg>

      {balao && (
        <div className="absolute" style={{ left: pct(FOTO.x + FOTO.w * 0.8, W), top: pct(FOTO.y, H) }}>
          {balao}
        </div>
      )}
    </div>
  );
}
