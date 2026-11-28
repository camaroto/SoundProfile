import { salvarAlbumBibliotecaAction } from "./actions";

export default function FormAlbumBiblioteca({ idAlbum, compacto = false }: { idAlbum: number; compacto?: boolean }) {
  return (
    <form action={salvarAlbumBibliotecaAction} className={compacto ? "flex flex-wrap items-center gap-2" : "mt-5 flex flex-wrap items-center gap-3"}>
      <input type="hidden" name="idAlbum" value={idAlbum} />
      <label htmlFor={`status-biblioteca-${idAlbum}`} className="sr-only">Status na biblioteca</label>
      <select
        id={`status-biblioteca-${idAlbum}`}
        name="status"
        defaultValue="QUERO_OUVIR"
        className="min-w-0 rounded-lg border border-white/10 bg-neutral-900 px-3 py-2.5 text-sm text-white outline-none transition focus:border-violet-500"
      >
        <option value="QUERO_OUVIR">Quero ouvir</option>
        <option value="OUVINDO">Ouvindo</option>
        <option value="JA_OUVI">Já ouvi</option>
        <option value="FAVORITO">Favoritos</option>
      </select>
      <button
        type="submit"
        className="rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500"
      >
        {compacto ? "Salvar" : "Adicionar à biblioteca"}
      </button>
    </form>
  );
}
