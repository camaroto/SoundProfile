import type { ReactNode } from "react";

const W = 2172;
const H = 724;
const FOTO = { x: 126, y: 411, w: 254, h: 251 };
const pct = (v: number, total: number) => `${(v / total) * 100}%`;

type Props = {
  nome: string;
  banner?: string | null;
  avatar?: string | null;
  balao?: ReactNode;
  bannerPosicao?: string;
  bannerZoom?: number;
};

export default function PalcoCbjr({ nome, banner, avatar, balao, bannerPosicao, bannerZoom }: Props) {
  return (
    <div className="relative w-full overflow-hidden rounded-2xl" style={{ aspectRatio: `${W} / ${H}`, containerType: "inline-size" }}>
      <div className="absolute inset-0 overflow-hidden bg-gradient-to-br from-violet-950 via-[#171020] to-fuchsia-950">
        {banner && (
          <img
            src={banner}
            alt={`Banner de ${nome}`}
            className="absolute inset-0 h-full w-full object-cover"
            style={{ objectPosition: bannerPosicao ?? "50% 50%", transform: `scale(${(bannerZoom ?? 100) / 100})` }}
          />
        )}
      </div>

      <div
        className="absolute z-10 flex items-center justify-center overflow-hidden rounded-full bg-[#171020]"
        style={{ left: pct(FOTO.x, W), top: pct(FOTO.y, H), width: pct(FOTO.w, W), height: pct(FOTO.h, H) }}
      >
        {avatar ? (
          <img src={avatar} alt={`Avatar de ${nome}`} className="h-full w-full object-cover" />
        ) : (
          <span role="img" aria-label={`Avatar de ${nome}`} className="font-semibold text-violet-300" style={{ fontSize: "3.2cqw" }}>
            {nome[0]?.toUpperCase() ?? "♫"}
          </span>
        )}
      </div>

      <img
        src="/molduras/moldura-cbjr-guitarra-asas.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 h-full w-full object-fill"
      />

      {balao && (
        <div className="absolute z-30" style={{ left: pct(FOTO.x + FOTO.w * 0.8, W), top: pct(FOTO.y, H) }}>
          {balao}
        </div>
      )}
    </div>
  );
}
