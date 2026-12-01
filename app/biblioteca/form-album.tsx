import SeletorStatusBiblioteca from "./seletor-status";

export default function FormAlbumBiblioteca({ idAlbum, compacto = false }: { idAlbum: number; compacto?: boolean }) {
  return (
    <div className={compacto ? "flex w-full flex-wrap items-center gap-2" : "mt-5 flex flex-wrap items-center gap-3"}>
      <SeletorStatusBiblioteca idAlbum={idAlbum} statusInicial="QUERO_OUVIR" titulo="álbum" jaSalvo={false} />
      {!compacto && <span className="text-xs text-white/40">Escolha uma categoria e clique em Salvar para adicionar à biblioteca.</span>}
    </div>
  );
}
