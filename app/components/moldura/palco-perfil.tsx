import type { IdBalao, IdEnfeite, IdMoldura } from "@/lib/molduras";
import BalaoPerfil, { EnfeiteFoto } from "./balao";
import MolduraCanvas from "./moldura-canvas";
import PalcoCbjr from "./moldura-cbjr";
import PalcoDragao from "./moldura-dragao";
import PalcoEstrelas from "./moldura-estrelas";
import PalcoGotica from "./moldura-gotica";
import PalcoJapao from "./moldura-japao";
import PalcoSakura from "./moldura-sakura";

export default function PalcoPerfil({
  nome,
  banner,
  avatar,
  moldura,
  balao,
  enfeite,
}: {
  nome: string;
  banner: string | null;
  avatar: string | null;
  moldura: IdMoldura;
  balao: IdBalao | null;
  enfeite: IdEnfeite | null;
}) {
  const elementoBalao = balao ? <BalaoPerfil tipo={balao} /> : undefined;
  const elementoEnfeite = enfeite ? <EnfeiteFoto tipo={enfeite} /> : null;
  const props = { nome, banner, avatar, balao: elementoBalao };

  const palco = (() => { switch (moldura) {
    case "chorao":
      return <PalcoCbjr {...props} />;
    case "dragao":
      return <PalcoDragao {...props} />;
    case "estrelas":
      return <PalcoEstrelas {...props} />;
    case "gotica":
      return <PalcoGotica {...props} />;
    case "japao":
      return <PalcoJapao {...props} />;
    case "sakura":
      return <PalcoSakura {...props} />;
    case "kraken":
      return (
        <div className="relative w-full" style={{ aspectRatio: "2172 / 724", containerType: "inline-size" }}>
          <div className="absolute inset-0 w-full overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-violet-950 via-[#171020] to-fuchsia-950">
            {banner && <img src={banner} alt={`Banner de ${nome}`} className="absolute inset-0 h-full w-full object-cover object-center" />}
            <div className="absolute inset-0 bg-gradient-to-t from-[#08070d]/65 via-transparent to-transparent" />
          </div>
          <div className="absolute z-10 overflow-hidden rounded-full bg-[#171020]" style={{ left: "5.801%", top: "56.768%", width: "11.694%", height: "34.669%" }}>
            {avatar ? <img src={avatar} alt={`Foto de ${nome}`} className="h-full w-full object-cover" /> : (
              <div role="img" aria-label={`Foto de ${nome}`} className="flex h-full w-full items-center justify-center bg-gradient-to-br from-violet-950 via-[#171020] to-fuchsia-950 font-semibold text-violet-300" style={{ fontSize: "3.2cqw" }}>
                {nome[0]?.toUpperCase() ?? "♫"}
              </div>
            )}
          </div>
          {elementoBalao && <div className="absolute z-30" style={{ left: "11.510%", top: "80.110%", transform: "translateY(-100%)" }}>{elementoBalao}</div>}
          {elementoEnfeite && <div className="pointer-events-none absolute z-20" style={{ left: "5.801%", top: "56.768%", width: "11.694%", height: "34.669%" }}>{elementoEnfeite}</div>}
          <MolduraCanvas moldura={moldura} />
        </div>
      );
  }
}
