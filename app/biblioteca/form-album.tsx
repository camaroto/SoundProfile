import SeletorStatusBiblioteca from "./seletor-status";
import { BotaoFavorito } from "@/app/components/avaliacoes";

export default function FormAlbumBiblioteca({ idAlbum, compacto = false, favorito = false }: { idAlbum: number; compacto?: boolean; favorito?: boolean }) {
  return (
    <div className={compacto ? "flex flex-wrap items-center gap-2" : "mt-5 flex flex-wrap items-center gap-3"}>
      <SeletorStatusBiblioteca idAlbum={idAlbum} statusInicial="QUERO_OUVIR" titulo="álbum" jaSalvo={false} />\n      <BotaoFavorito tipo="album" idItem={idAlbum} favorito={favorito} />
      {!compacto && <span className="text-xs text-white/40">Escolha uma categoria e clique em Salvar para adicionar à biblioteca.</span>}
    </div>
  );
}
