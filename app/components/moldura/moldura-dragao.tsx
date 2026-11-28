// app/components/moldura/moldura-dragao.tsx
// Mesmas medidas do template SoundProfileFrame.java: 2172 x 724.
// Banner, foto e desenhos escalam juntos, então o encaixe vale em qualquer tela.
import type { ReactNode } from "react";

const W = 2172;
const H = 724;
const FOTO = { x: 126, y: 411, w: 254, h: 251 };
const CX = FOTO.x + FOTO.w / 2;
const CY = FOTO.y + FOTO.h / 2;

const pct = (v: number, total: number) => `${(v / total) * 100}%`;

// Dragões originais: um grande no canto direito e outro enrolado na foto.
type P = [number, number];

/** Pontos ao longo de curvas de Bézier cúbicas encadeadas. */
function amostrar(curvas: P[][], passos = 40) {
  return curvas.flatMap(([a, b, c, d], n) =>
    Array.from({ length: passos + (n === curvas.length - 1 ? 1 : 0) }, (_, i) => {
      const t = i / passos, u = 1 - t;
      return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]) as P;
    }),
  );
}

/** Corpo afilado: do rabo (fino) ao pescoço (grosso), com espinhos e barriga. */
function Corpo({ curvas, de, ate, lado = 1 }: { curvas: P[][]; de: number; ate: number; lado?: 1 | -1 }) {
  const pts = amostrar(curvas);
  const info = pts.map(([x, y], i) => {
    const [ax, ay] = pts[Math.max(i - 1, 0)];
    const [bx, by] = pts[Math.min(i + 1, pts.length - 1)];
    const m = Math.hypot(bx - ax, by - ay) || 1;
    const f = i / (pts.length - 1);
    return { x, y, tx: (bx - ax) / m, ty: (by - ay) / m, nx: (-(by - ay) / m) * lado, ny: ((bx - ax) / m) * lado, r: de + (ate - de) * Math.min(1, f * 1.5) };
  });
  const xy = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  const borda = (k: number) => info.map((p) => xy(p.x + p.nx * p.r * k, p.y + p.ny * p.r * k));
  const contorno = `M${borda(1).join(" L")} L${borda(-1).reverse().join(" L")} Z`;
  const rabo = info[0];

  return (
    <g strokeLinejoin="round">
      {/* espinhos */}
      {info.filter((_, i) => i % 7 === 3).map((p) => (
        <path
          key={`${p.x}-${p.y}`}
          d={`M${xy(p.x + p.nx * p.r * 0.7 + p.tx * p.r * 0.5, p.y + p.ny * p.r * 0.7 + p.ty * p.r * 0.5)} L${xy(p.x + p.nx * p.r * 1.85 - p.tx * p.r * 0.7, p.y + p.ny * p.r * 1.85 - p.ty * p.r * 0.7)} L${xy(p.x + p.nx * p.r * 0.7 - p.tx * p.r * 0.5, p.y + p.ny * p.r * 0.7 - p.ty * p.r * 0.5)} Z`}
          fill="url(#pd-espinho)" stroke="#2b0505" strokeWidth="3"
        />
      ))}
      {/* ponta do rabo */}
      <path
        d={`M${xy(rabo.x - rabo.tx * 46, rabo.y - rabo.ty * 46)} L${xy(rabo.x + rabo.nx * 22, rabo.y + rabo.ny * 22)} L${xy(rabo.x + rabo.tx * 14, rabo.y + rabo.ty * 14)} L${xy(rabo.x - rabo.nx * 22, rabo.y - rabo.ny * 22)} Z`}
        fill="url(#pd-espinho)" stroke="#2b0505" strokeWidth="3"
      />
      <path d={contorno} fill="url(#pd-pele)" stroke="#2b0505" strokeWidth="5" />
      {/* escamas */}
      {info.filter((_, i) => i % 4 === 0 && i > 4).map((p) => (
        <path
          key={`e${p.x}-${p.y}`}
          d={`M${xy(p.x + p.nx * p.r * 0.75, p.y + p.ny * p.r * 0.75)} Q${xy(p.x + p.tx * p.r * 0.6, p.y + p.ty * p.r * 0.6)} ${xy(p.x - p.nx * p.r * 0.1, p.y - p.ny * p.r * 0.1)}`}
          fill="none" stroke="#fca5a5" strokeWidth="2.5" opacity=".45"
        />
      ))}
      {/* placas da barriga */}
      {info.filter((_, i) => i % 3 === 0 && i > 6).map((p) => (
        <line
          key={`b${p.x}-${p.y}`}
          x1={p.x - p.nx * p.r * 0.38} y1={p.y - p.ny * p.r * 0.38} x2={p.x - p.nx * p.r * 0.88} y2={p.y - p.ny * p.r * 0.88}
          stroke="#fbbf24" strokeWidth={Math.max(3, p.r * 0.2)} strokeLinecap="round"
        />
      ))}
    </g>
  );
}

/** Cabeça de perfil olhando para a direita; o pescoço entra em (0,0). */
function Cabeca({ fogo }: { fogo?: boolean }) {
  return (
    <g stroke="#2b0505" strokeWidth="5" strokeLinejoin="round">
      {fogo && (
        <g stroke="none">
          <path className="pd-fogo" d="M150 22 C210 -30 270 -10 360 -42 C330 -4 370 6 420 6 C370 22 396 46 372 70 C320 52 300 84 232 66 C206 62 180 48 150 22 Z" fill="url(#pd-chama)" />
          <path className="pd-fogo" style={{ animationDelay: "-.17s" }} d="M150 24 C200 0 250 12 316 4 C290 24 310 30 330 38 C270 38 250 56 150 24 Z" fill="#fef9c3" />
        </g>
      )}
      {/* crina e chifres */}
      <path d="M10 -34 L-62 -58 L-22 -26 L-74 -12 L-24 0 L-64 34 L8 24 Z" fill="url(#pd-espinho)" />
      <path d="M46 -48 C20 -92 -24 -108 -80 -100 C-40 -86 -8 -66 8 -30 Z" fill="url(#pd-chifre)" />
      <path d="M76 -50 C66 -84 40 -106 2 -118 C26 -90 36 -70 40 -40 Z" fill="url(#pd-chifre)" />
      {/* garganta e mandíbula aberta */}
      <path d="M52 8 L158 20 L96 40 Z" fill="#450a0a" stroke="none" />
      <path d="M0 22 C34 26 62 38 92 46 C118 54 140 56 158 48 C150 70 118 82 82 76 C46 72 20 56 -6 36 Z" fill="url(#pd-pele)" />
      <path d="M82 45 L90 28 L98 49 M112 53 L120 36 L128 55 M138 54 L146 40 L150 52" fill="#fff7ed" strokeWidth="3" />
      {/* crânio e focinho */}
      <path d="M-6 -34 C18 -60 66 -62 94 -40 C112 -30 140 -30 164 -18 C180 -10 182 8 166 16 C140 22 108 14 80 18 C52 22 26 36 -6 30 C-20 8 -20 -14 -6 -34 Z" fill="url(#pd-pele)" />
      <path d="M92 17 L99 36 L108 17 M122 17 L129 34 L137 17 M150 18 L155 32 L162 15" fill="#fff7ed" strokeWidth="3" />
      {/* sobrancelha, olho, narina e bigode */}
      <ellipse className="pd-neon" cx="68" cy="-22" rx="26" ry="18" fill="#fbbf24" stroke="none" opacity=".45" />
      <path d="M48 -24 Q68 -40 90 -22 Q70 -8 48 -24 Z" fill="#fde047" strokeWidth="3" />
      <ellipse cx="70" cy="-22" rx="3.5" ry="10" fill="#2b0505" stroke="none" />
      <path d="M34 -42 Q66 -58 100 -32 Q66 -40 34 -42 Z" fill="#7f1d1d" strokeWidth="3" />
      <ellipse cx="154" cy="-6" rx="6" ry="4" fill="#2b0505" stroke="none" />
      <path d="M146 4 C170 26 150 60 112 96 M128 8 C96 22 66 14 38 56" fill="none" stroke="#fbbf24" strokeWidth="5" strokeLinecap="round" />
    </g>
  );
}

/** Asa membranosa; o ombro fica em (0,0). */
function Asa() {
  return (
    <g stroke="#2b0505" strokeWidth="5" strokeLinejoin="round">
      <path d="M0 0 C-30 -90 -80 -170 -130 -230 C-170 -290 -240 -320 -330 -318 C-290 -286 -272 -250 -280 -206 C-232 -222 -200 -196 -198 -150 C-152 -164 -116 -138 -118 -92 C-80 -100 -50 -70 -48 -30 Z" fill="url(#pd-membrana)" />
      <g fill="none" stroke="#fbbf24" strokeLinecap="round">
        <path d="M0 0 C-30 -90 -80 -170 -130 -230" strokeWidth="14" />
        <path d="M-130 -230 C-170 -290 -240 -320 -326 -318" strokeWidth="8" />
        <path d="M-130 -230 Q-210 -250 -278 -208 M-130 -230 Q-180 -206 -197 -152 M-128 -228 Q-132 -160 -119 -94" strokeWidth="5" />
      </g>
      <path d="M-130 -230 L-128 -272 L-112 -232 Z" fill="#fde68a" strokeWidth="3" />
    </g>
  );
}

// Dragão grande: rabo no alto, desce pela direita e a cabeça termina embaixo, virada para a esquerda.
const GRANDE: P[][] = [
  [[1330, 62], [1470, 20], [1560, 120], [1730, 82]],
  [[1730, 82], [1900, 44], [2110, 60], [2108, 250]],
  [[2108, 250], [2106, 420], [1990, 430], [2070, 540]],
  [[2070, 540], [2145, 650], [1990, 680], [1880, 582]],
];

// Dragão da foto: dá quase uma volta em torno da abertura.
const arco = (graus: number, raio: number): P => [CX + Math.cos((graus * Math.PI) / 180) * raio, CY + Math.sin((graus * Math.PI) / 180) * raio];
const NA_FOTO: P[][] = [0, 1, 2].map((i) => {
  const a = -25 + i * 95, k = (4 / 3) * Math.tan((95 * Math.PI) / 720), R = 154;
  const [x0, y0] = arco(a, R), [x1, y1] = arco(a + 95, R);
  const r0 = (a * Math.PI) / 180, r1 = ((a + 95) * Math.PI) / 180;
  return [[x0, y0], [x0 - Math.sin(r0) * R * k, y0 + Math.cos(r0) * R * k], [x1 + Math.sin(r1) * R * k, y1 - Math.cos(r1) * R * k], [x1, y1]];
});

const CSS = `
.pd-asa{transform-origin:0px 0px;animation:pd-asa 1.6s ease-in-out infinite alternate}
.pd-fogo{transform-origin:150px 22px;animation:pd-fogo .35s ease-in-out infinite alternate}
.pd-neon{animation:pd-neon 2.2s ease-in-out infinite}
.pd-respira{animation:pd-respira 3.2s ease-in-out infinite}
@keyframes pd-asa{from{transform:rotate(-7deg)}to{transform:rotate(9deg)}}
@keyframes pd-fogo{from{transform:scale(.8,.86);opacity:.8}to{transform:scale(1.05,1.05);opacity:1}}
@keyframes pd-neon{50%{opacity:.1}}
@keyframes pd-respira{50%{transform:translateY(-7px)}}
@media (prefers-reduced-motion:reduce){.pd-asa,.pd-fogo,.pd-neon,.pd-respira{animation:none}}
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

export default function PalcoDragao({ nome, banner, avatar, balao, bannerPosicao, bannerZoom }: Props) {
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
          <linearGradient id="pd-borda" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={W} y2={H}>
            <stop offset="0" stopColor="#fbbf24" />
            <stop offset=".35" stopColor="#dc2626" />
            <stop offset=".65" stopColor="#7c2d12" />
            <stop offset="1" stopColor="#fbbf24" />
          </linearGradient>
          <linearGradient id="pd-pele" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ef4444" />
            <stop offset=".55" stopColor="#b91c1c" />
            <stop offset="1" stopColor="#5f0f0f" />
          </linearGradient>
          <linearGradient id="pd-espinho" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fde047" />
            <stop offset="1" stopColor="#ea580c" />
          </linearGradient>
          <linearGradient id="pd-chifre" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff7ed" />
            <stop offset="1" stopColor="#b45309" />
          </linearGradient>
          <linearGradient id="pd-membrana" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f97316" />
            <stop offset=".5" stopColor="#b91c1c" />
            <stop offset="1" stopColor="#450a0a" />
          </linearGradient>
          <linearGradient id="pd-chama" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fef08a" />
            <stop offset=".45" stopColor="#f97316" />
            <stop offset="1" stopColor="#dc2626" />
          </linearGradient>
        </defs>

        <rect className="pd-neon" x="14" y="14" width={W - 28} height={H - 28} rx="26" fill="none" stroke="url(#pd-borda)" strokeWidth="28" opacity=".3" />
        <rect x="9" y="9" width={W - 18} height={H - 18} rx="30" fill="none" stroke="url(#pd-borda)" strokeWidth="16" />
        <rect x="20" y="20" width={W - 40} height={H - 40} rx="20" fill="none" stroke="#1c0a05" strokeWidth="7" />
        <rect x="27" y="27" width={W - 54} height={H - 54} rx="15" fill="none" stroke="#fde68a" strokeWidth="2" opacity=".7" />

        {/* anel da foto */}
        <circle className="pd-neon" cx={CX} cy={CY} r="140" fill="none" stroke="#f97316" strokeWidth="24" opacity=".35" />
        <circle cx={CX} cy={CY} r="133" fill="none" stroke="#1c0a05" strokeWidth="12" />
        <circle cx={CX} cy={CY} r="133" fill="none" stroke="url(#pd-borda)" strokeWidth="6" />

        {/* dragão enrolado na foto */}
        <Corpo curvas={NA_FOTO} de={4} ate={22} lado={-1} />
        <g transform={`translate(${arco(258, 174).join(" ")}) rotate(-2) scale(.52)`}>
          <Cabeca />
        </g>

        {/* dragão grande */}
        <g className="pd-respira">
          <g transform="translate(2085 400) scale(.95)"><g className="pd-asa"><Asa /></g></g>
          <Corpo curvas={GRANDE} de={5} ate={44} lado={-1} />
          <g transform="translate(1895 585) scale(-1.28 1.28) rotate(-3)"><Cabeca fogo /></g>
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
