import espadas from "./moldura-espadas-animada.webp";
import lula from "./moldura-lula-animada.webp";
import lunar from "./moldura-lunar-animada.webp";
import type { IdBalao, IdMoldura } from "@/lib/molduras";

const W = 2172;
const H = 724;
const FOTO = { x: 126, y: 411, w: 254, h: 251 };
const pct = (v: number, total: number) => `${(v / total) * 100}%`;

type Props = {
  nome: string;
  banner: string | null;
  avatar: string | null;
  balao?: React.ReactNode;
  bannerPosicao?: string;
  bannerZoom?: number;
  moldura: Extract<IdMoldura, "espadas" | "lula" | "lunar">;
};

const IMAGENS = { espadas, lula, lunar };

export default function MolduraWebp({
  nome,
  banner,
  avatar,
  balao,
  bannerPosicao = "50% 50%",
  bannerZoom = 100,
  moldura,
}: Props) {
  const imagem = IMAGENS[moldura];

  return (
    <div className="relative w-full" style={{ aspectRatio: `${W} / ${H}` }}>
      <div className="absolute inset-0 overflow-hidden rounded-[1.4%/4.2%] bg-gradient-to-br from-violet-950 via-[#171020] to-fuchsia-950">
        {banner && (
          <img
            src={banner}
            alt={`Banner de ${nome}`}
            className="h-full w-full object-cover"
            style={{ objectPosition: bannerPosicao, transform: `scale(${bannerZoom / 100})` }}
          />
        )}
      </div>

      <div
        className="absolute z-10 flex items-center justify-center overflow-hidden rounded-full bg-[#171020]"
        style={{ left: pct(FOTO.x, W), top: pct(FOTO.y, H), width: pct(FOTO.w, W), height: pct(FOTO.h, H) }}
      >
        {avatar ? (
          <img src={avatar} alt={`Foto de ${nome}`} className="h-full w-full object-cover" />
        ) : (
          <span role="img" aria-label={`Foto de ${nome}`} className="text-2xl font-semibold text-violet-300 sm:text-5xl">
            {nome[0]?.toUpperCase() ?? "♫"}
          </span>
        )}
      </div>

      {balao && (
        <div className="absolute z-30" style={{ left: pct(FOTO.x + FOTO.w * 0.8, W), top: pct(FOTO.y, H) }}>
          {balao}
        </div>
      )}

      <img
        src={imagem.src}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 h-full w-full object-fill"
      />
    </div>
  );
}
