// app/components/moldura/moldura-japao.tsx
// Mesmas medidas do template SoundProfileFrame.java: 2172 x 724.
// Banner, foto e desenhos escalam juntos, então o encaixe vale em qualquer tela.
import type { ReactNode } from "react";

const W = 2172;
const H = 724;
const FOTO = { x: 126, y: 411, w: 254, h: 251 };
const CX = FOTO.x + FOTO.w / 2;
const CY = FOTO.y + FOTO.h / 2;

const pct = (v: number, total: number) => `${(v / total) * 100}%`;

// Tema japonês: ondas seigaiha, bambu, lanternas, sol, monte Fuji, torii e carpas.
const FOLHA = "M0 0 C22 -14 52 -12 78 0 C52 8 22 10 0 0 Z";

function Bambu({ x, altura, g }: { x: number; altura: number; g: number }) {
  return (
    <g transform={`translate(${x} 20) rotate(${g})`} stroke="#14532d" strokeWidth="3">
      {Array.from({ length: altura }, (_, i) => (
        <g key={i}>
          <rect x="-12" y={i * 62} width="24" height="58" rx="5" fill="#4d9a45" />
          <path d={`M-14 ${i * 62 + 59} H14`} strokeWidth="6" />
          <path d={`M-5 ${i * 62 + 8} v40`} stroke="#bbf7a0" opacity=".6" />
        </g>
      ))}
    </g>
  );
}

const Folhas = ({ x, y, g }: { x: number; y: number; g: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${g})`}>
    <g className="pj-balanco" fill="#65b457" stroke="#14532d" strokeWidth="2.5">
      {[-28, 6, 40].map((a) => <path key={a} d={FOLHA} transform={`rotate(${a}) scale(1.15)`} />)}
    </g>
  </g>
);

/** Lanterna de papel pendurada na borda de cima. */
function Lanterna({ x, corda, e, atraso }: { x: number; corda: number; e: number; atraso: number }) {
  return (
    <g transform={`translate(${x} 24)`}>
      <g className="pj-pendulo" style={{ animationDelay: `-${atraso}s` }}>
        <path d={`M0 0 V${corda}`} stroke="#f6c453" strokeWidth="4" />
        <g transform={`translate(0 ${corda}) scale(${e})`} stroke="#450a0a" strokeWidth="3">
          <ellipse className="pj-luz" cy="52" rx="66" ry="68" fill="#fbbf24" stroke="none" opacity=".25" />
          <ellipse cy="52" rx="44" ry="48" fill="#dc2626" />
          <path d="M0 4 V100 M-22 11 C-34 36 -34 68 -22 93 M22 11 C34 36 34 68 22 93" fill="none" stroke="#7f1d1d" />
          <rect x="-24" y="-2" width="48" height="13" rx="3" fill="#1c1917" />
          <rect x="-24" y="93" width="48" height="13" rx="3" fill="#1c1917" />
          <path d="M0 106 V122 M-7 122 L-10 146 M0 122 V148 M7 122 L10 146" fill="none" stroke="#f6c453" strokeWidth="4" />
        </g>
      </g>
    </g>
  );
}

/** Monte Fuji, sol e torii no canto inferior direito. */
const Paisagem = () => (
  <g strokeLinejoin="round">
    <circle cx="2030" cy="500" r="76" fill="#e23d28" />
    <path d="M1650 690 C1760 640 1850 540 1898 478 Q1925 464 1952 478 C2000 540 2070 630 2150 668 V690 Z" fill="#3b5b92" stroke="#14213d" strokeWidth="4" />
    <path d="M1898 478 Q1925 464 1952 478 L1992 530 L1966 522 L1950 548 L1926 520 L1902 546 L1886 522 L1858 530 Z" fill="#f8fafc" stroke="#14213d" strokeWidth="3" />
    <g fill="#d9381e" stroke="#450a0a" strokeWidth="3">
      <path d="M1712 576 h20 l6 118 h-24 Z M1832 576 h20 l6 118 h-24 Z" />
      <path d="M1702 600 h164 v16 h-164 Z" />
      <path d="M1672 540 Q1782 572 1892 540 L1884 566 Q1782 592 1680 566 Z" />
      <path d="M1668 530 Q1782 562 1896 530 L1894 544 Q1782 576 1670 544 Z" fill="#1c1917" />
      <rect x="1773" y="574" width="18" height="28" />
    </g>
  </g>
);

/** Carpa vista de cima, nadando para a direita. */
const Carpa = ({ cor, mancha }: { cor: string; mancha: string }) => (
  <g stroke="#7c2d12" strokeWidth="3" strokeLinejoin="round">
    <g className="pj-cauda">
      <path d="M-52 0 C-74 -8 -88 -30 -108 -28 C-96 -10 -96 10 -108 28 C-88 30 -74 8 -52 0 Z" fill={cor} />
    </g>
    <path d="M6 -22 L-18 -46 L-24 -20 Z M6 22 L-18 46 L-24 20 Z" fill={cor} />
    <path d="M58 0 C52 -26 14 -30 -14 -21 C-34 -15 -48 -6 -58 0 C-48 6 -34 15 -14 21 C14 30 52 26 58 0 Z" fill={cor} />
    <path d="M30 -17 C16 -6 4 -10 6 -24 Z M-6 6 C8 -4 22 4 14 18 C4 24 -10 18 -6 6 Z" fill={mancha} stroke="none" />
    <circle cx="42" cy="-10" r="4" fill="#1c1917" stroke="none" />
    <circle cx="42" cy="10" r="4" fill="#1c1917" stroke="none" />
    <path d="M56 -6 q16 -6 20 -16 M56 6 q16 6 20 16" fill="none" />
  </g>
);

const CSS = `
.pj-pendulo{transform-origin:0px 0px;animation:pj-pendulo 3.6s ease-in-out infinite}
.pj-balanco{transform-origin:0px 0px;animation:pj-balanco 3s ease-in-out infinite}
.pj-luz{animation:pj-luz 2.4s ease-in-out infinite}
.pj-nada{animation:pj-nada 5s ease-in-out infinite}
.pj-cauda{transform-origin:-52px 0px;animation:pj-cauda .7s ease-in-out infinite alternate}
@keyframes pj-pendulo{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}
@keyframes pj-balanco{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(6deg)}}
@keyframes pj-luz{50%{opacity:.07}}
@keyframes pj-nada{50%{transform:translate(34px,-6px)}}
@keyframes pj-cauda{from{transform:rotate(-16deg)}to{transform:rotate(16deg)}}
@media (prefers-reduced-motion:reduce){.pj-pendulo,.pj-balanco,.pj-luz,.pj-nada,.pj-cauda{animation:none}}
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

export default function PalcoJapao({ nome, banner, avatar, balao, bannerPosicao, bannerZoom }: Props) {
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
          {/* ondas seigaiha */}
          <pattern id="pj-ondas" width="36" height="18" patternUnits="userSpaceOnUse">
            <rect width="36" height="18" fill="#14213d" />
            {[[18, 0], [0, 9], [36, 9], [18, 18], [0, 27], [36, 27]].map(([cx, cy]) => (
              <g key={`${cx}-${cy}`} fill="#14213d" stroke="#e8dcc0" strokeWidth="1.6">
                <circle cx={cx} cy={cy} r="17" />
                <circle cx={cx} cy={cy} r="11" />
                <circle cx={cx} cy={cy} r="5" />
              </g>
            ))}
          </pattern>
          <mask id="pj-fora-da-foto" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
            <rect width={W} height={H} fill="#fff" />
            <circle cx={CX} cy={CY} r="128" fill="#000" />
          </mask>
        </defs>

        <g mask="url(#pj-fora-da-foto)">
          <path fillRule="evenodd" fill="url(#pj-ondas)" d={`M0 0 H${W} V${H} H0 Z M34 34 V${H - 34} H${W - 34} V34 Z`} />
          <rect x="4" y="4" width={W - 8} height={H - 8} fill="none" stroke="#f6c453" strokeWidth="6" />
          <rect x="36" y="36" width={W - 72} height={H - 72} fill="none" stroke="#d9381e" strokeWidth="7" />
          <rect x="43" y="43" width={W - 86} height={H - 86} fill="none" stroke="#f6c453" strokeWidth="3" />

          <Bambu x={76} altura={5} g={2} />
          <Bambu x={122} altura={3} g={-5} />
          <Folhas x={90} y={82} g={8} />
          <Folhas x={134} y={170} g={-12} />
          <Folhas x={86} y={260} g={24} />

          <Lanterna x={1790} corda={20} e={0.8} atraso={0} />
          <Lanterna x={1920} corda={62} e={1} atraso={1.2} />
          <Lanterna x={2060} corda={28} e={0.9} atraso={2.1} />

          <Paisagem />

          <g transform="translate(520 636)"><g className="pj-nada"><Carpa cor="#f97316" mancha="#fff7ed" /></g></g>
          <g transform="translate(700 662) scale(.7)"><g className="pj-nada" style={{ animationDelay: "-2.3s" }}><Carpa cor="#fff7ed" mancha="#dc2626" /></g></g>
        </g>

        {/* anel da foto */}
        <circle cx={CX} cy={CY} r="136" fill="none" stroke="#d9381e" strokeWidth="18" />
        <circle cx={CX} cy={CY} r="128" fill="none" stroke="#f6c453" strokeWidth="3" />
        <circle cx={CX} cy={CY} r="145" fill="none" stroke="#f6c453" strokeWidth="4" />
        <circle cx={CX} cy={CY} r="136" fill="none" stroke="#f6c453" strokeWidth="7" strokeLinecap="round" strokeDasharray="1 34.6" />
      </svg>

      {balao && (
        <div className="absolute" style={{ left: pct(FOTO.x + FOTO.w * 0.8, W), top: pct(FOTO.y, H) }}>
          {balao}
        </div>
      )}
    </div>
  );
}
