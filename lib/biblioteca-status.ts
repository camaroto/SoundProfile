import { query } from "./db";

export type StatusBiblioteca = "QUERO_OUVIR" | "OUVINDO" | "JA_OUVI";

/** Status do álbum na biblioteca de quem está logado; nulo se ele ainda não foi adicionado. */
export async function statusAlbumNaBiblioteca(idUsuario: number, idAlbum: number): Promise<StatusBiblioteca | null> {
  const [linha] = await query<{ status: string }>(
    "SELECT status FROM BibliotecaAlbum WHERE idUsuario = $1 AND idAlbum = $2",
    [idUsuario, idAlbum],
  );
  if (!linha) return null;
  // Registros antigos com status FAVORITO contam como "quero ouvir" (a API também faz isso).
  return linha.status === "OUVINDO" || linha.status === "JA_OUVI" ? linha.status : "QUERO_OUVIR";
}
