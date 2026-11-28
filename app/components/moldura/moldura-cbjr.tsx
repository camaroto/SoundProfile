// app/components/moldura/moldura-cbjr.tsx
// Mesmas medidas do template SoundProfileFrame.java: 2172 x 724.
// Banner, foto e desenhos escalam juntos, então o encaixe vale em qualquer tela.
import type { ReactNode } from "react";

const W = 2172;
const H = 724;
const FOTO = { x: 126, y: 411, w: 254, h: 251 };
const CX = FOTO.x + FOTO.w / 2;
const CY = FOTO.y + FOTO.h / 2;

const pct = (v: number, total: number) => `${(v / total) * 100}%`;

const CSS = `
.pc-balanco,.pc-flutua,.pc-pisca,.pc-gira{transform-box:fill-box;transform-origin:center}
.pc-balanco{animation:pc-balanco 3s ease-in-out infinite}
.pc-flutua{animation:pc-flutua 3s ease-in-out infinite}
.pc-pisca{animation:pc-pisca 2.4s ease-in-out infinite}
.pc-gira{animation:pc-gira 20s linear infinite}
.pc-neon{animation:pc-pisca 3s ease-in-out infinite}
@keyframes pc-balanco{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}
@keyframes pc-flutua{0%,100%{transform:translateY(-5px)}50%{transform:translateY(5px)}}
@keyframes pc-pisca{50%{opacity:.35}}
@keyframes pc-gira{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.pc-balanco,.pc-flutua,.pc-pisca,.pc-gira,.pc-neon{animation:none}}
`;

function Guitarra() {
  return (
    <g transform="translate(-50 -120)">
      <path d="M40 6 L62 2 L60 40 L43 40 Z" fill="#18181b" stroke="#fff" strokeWidth="2" />
      {[10, 20, 30].map((y) => <circle key={y} cx="36" cy={y} r="3.5" fill="#d4d4d8" />)}
      <rect x="43" y="38" width="15" height="112" fill="#a16207" />
      {[52, 66, 80, 94, 108, 122].map((y) => <rect key={y} x="43" y={y} width="15" height="2" fill="#e4e4e7" />)}
      <path d="M43 134 C30 122 12 120 14 138 C16 154 28 156 22 170 C6 190 8 232 50 234 C92 236 96 196 80 176 C72 164 82 158 88 144 C90 130 70 132 58 142 Z" fill="#c83c5a" stroke="#fff" strokeWidth="3" />
      <path d="M36 158 C32 180 34 204 52 208 C70 208 72 188 64 172 L62 152 L40 150 Z" fill="#19191e" />
      {[166, 188, 212].map((y) => <rect key={y} x="39" y={y} width="23" height="7" rx="2" fill="#d4d4d8" />)}
      <circle cx="73" cy="205" r="5" fill="#78c8ff" />
      <circle cx="68" cy="219" r="5" fill="#78c8ff" />
      {[46, 50.5, 55].map((x) => <line key={x} x1={x} y1="30" x2={x} y2="214" stroke="#fafafa" strokeWidth=".8" />)}
    </g>
  );
}

function Skate() {
  return (
    <g transform="translate(-90 -28)">
      <path d="M6 8 Q16 26 36 24 L144 24 Q164 26 174 8" fill="none" stroke="#c83c5a" strokeWidth="9" strokeLinecap="round" />
      <path d="M10 6 Q19 20 37 19 L143 19 Q161 20 170 6" fill="none" stroke="#19191e" strokeWidth="4" strokeLinecap="round" />
      {[48, 132].map((x) => (
        <g key={x}>
          <rect x={x - 11} y="28" width="22" height="7" rx="2" fill="#a1a1aa" />
          <circle cx={x} cy="43" r="10" fill="#f0f0f5" stroke="#78c8ff" strokeWidth="4" />
        </g>
      ))}
    </g>
  );
}

function Bola8() {
  return (
    <g>
      <circle r="38" fill="#19191e" stroke="#f0f0f5" strokeWidth="4" />
      <circle cy="-3" r="20" fill="#fff" />
      <text y="7" textAnchor="middle" fontSize="29" fontWeight="900" fontFamily="Arial Black, Arial, sans-serif" fill="#19191e">8</text>
    </g>
  );
}

const Raio = () => <path d="M4 -34 L-16 4 H-2 L-8 32 L16 -10 H2 L12 -34 Z" fill="#78c8ff" stroke="#19191e" strokeWidth="4" strokeLinejoin="round" />;

const Nota = () => (
  <g stroke="#19191e" strokeWidth="2" fill="#f0f0f5">
    <path d="M-6 14 V-20 L22 -26 V8 H17 V-17 L-1 -13 V14 Z" />
    <ellipse cx="-11" cy="15" rx="10" ry="8" />
    <ellipse cx="12" cy="9" rx="10" ry="8" />
  </g>
);

type Props = {
  nome: string;
  banner?: string | null;
  avatar?: string | null;
  /** Balão de fala (opcional), posicionado acima da foto. */
  balao?: ReactNode;
  bannerPosicao?: string;
  bannerZoom?: number;
};

export default function PalcoCbjr({ nome, banner, avatar, balao, bannerPosicao, bannerZoom }: Props) {
  return (
    <div className="relative w-full" style={{ aspectRatio: `${W} / ${H}` }}>
      <style>{CSS}</style>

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
        {/* borda */}
        <defs>
          <linearGradient id="pc-borda" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={W} y2={H}>
            <stop offset="0" stopColor="#ff3d6e" />
            <stop offset=".35" stopColor="#8b5cf6" />
            <stop offset=".65" stopColor="#38bdf8" />
            <stop offset="1" stopColor="#ff3d6e" />
          </linearGradient>
        </defs>
        {/* brilho, faixa em degradê e filetes */}
        <rect className="pc-neon" x="14" y="14" width={W - 28} height={H - 28} rx="26" fill="none" stroke="url(#pc-borda)" strokeWidth="28" opacity=".28" />
        <rect x="9" y="9" width={W - 18} height={H - 18} rx="30" fill="none" stroke="url(#pc-borda)" strokeWidth="16" />
        <rect x="20" y="20" width={W - 40} height={H - 40} rx="20" fill="none" stroke="#19191e" strokeWidth="7" />
        <rect x="27" y="27" width={W - 54} height={H - 54} rx="15" fill="none" stroke="#f0f0f5" strokeWidth="2" opacity=".7" />
        {/* cantoneiras */}
        {[
          `translate(36 36)`,
          `translate(${W - 36} 36) scale(-1 1)`,
          `translate(36 ${H - 36}) scale(1 -1)`,
          `translate(${W - 36} ${H - 36}) scale(-1 -1)`,
        ].map((t) => (
          <g key={t} transform={t} fill="none" strokeLinecap="round">
            <path d="M0 90 V18 Q0 0 18 0 H90" stroke="#19191e" strokeWidth="13" />
            <path d="M0 90 V18 Q0 0 18 0 H90" stroke="#f0f0f5" strokeWidth="6" />
          </g>
        ))}

        {/* anel da foto */}
        <circle cx={CX} cy={CY} r="134" fill="none" stroke="#19191e" strokeWidth="14" />
        <circle className="pc-gira" cx={CX} cy={CY} r="134" fill="none" stroke="#f0f0f5" strokeWidth="8" strokeDasharray="21.05 21.05" />
        <circle cx={CX} cy={CY} r="143" fill="none" stroke="#c83c5a" strokeWidth="5" />

        {/* canto superior esquerdo */}
        <g transform="translate(180 142) rotate(60)"><g className="pc-balanco"><Guitarra /></g></g>

        {/* canto superior direito */}
        <g transform="translate(2060 110) scale(1.6)"><g className="pc-flutua"><Bola8 /></g></g>
        <g transform="translate(1945 105) rotate(12) scale(1.5)"><g className="pc-pisca"><Raio /></g></g>
        <g transform="translate(1850 90) scale(1.4)"><g className="pc-flutua" style={{ animationDelay: "-1.2s" }}><Nota /></g></g>

        {/* canto inferior direito */}
        <g transform="translate(2010 565) rotate(-40)"><g className="pc-balanco" style={{ animationDelay: "-1.5s" }}><Guitarra /></g></g>
        <g transform="translate(1745 635) scale(1.4)"><g className="pc-flutua"><Skate /></g></g>

        {/* junto da foto, fora da abertura */}
        <g transform="translate(410 648)"><g className="pc-flutua" style={{ animationDelay: "-2s" }}><Bola8 /></g></g>
      </svg>

      {balao && (
        <div className="absolute" style={{ left: pct(FOTO.x + FOTO.w * 0.8, W), top: pct(FOTO.y, H) }}>
          {balao}
        </div>
      )}
    </div>
  );
}
