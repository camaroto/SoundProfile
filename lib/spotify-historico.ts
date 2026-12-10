/**
 * Converte os arquivos de histórico que o próprio Spotify entrega ao usuário (Privacidade da conta →
 * "Extended streaming history" ou "Dados da conta") para o formato que a API do SoundProfile aceita.
 * Roda no navegador: o arquivo completo é grande demais para passar pelo servidor.
 */

export type ReproducaoImportada = {
  /** Instante em que a reprodução terminou (ISO-8601, UTC). */
  fim: string;
  /** Milissegundos efetivamente tocados. */
  ms: number;
  idFaixa: string | null;
  nome: string;
  artista: string | null;
  album: string | null;
};

/** Trechos menores que isso são pulos acidentais e não entram (nem em minutos, nem em reproduções). */
export const MINIMO_MS = 5_000;

const texto = (valor: unknown): string | null =>
  typeof valor === "string" && valor.trim() !== "" ? valor.trim() : null;

function idDaUri(uri: unknown): string | null {
  const partes = typeof uri === "string" ? uri.split(":") : [];
  return partes.length === 3 && partes[0] === "spotify" && partes[1] === "track" ? partes[2] : null;
}

/** "2021-03-01 12:34" (histórico básico, em UTC) ou "2021-03-01T12:34:56Z" (histórico completo). */
function paraIso(valor: unknown): string | null {
  if (typeof valor !== "string") return null;
  let t = valor.trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(t)) {
    t = t.replace(" ", "T") + (t.length === 16 ? ":00Z" : "Z");
  }
  const data = new Date(t);
  return Number.isNaN(data.getTime()) ? null : data.toISOString();
}

function converter(item: unknown): ReproducaoImportada | null {
  if (typeof item !== "object" || item === null) return null;
  const r = item as Record<string, unknown>;

  // Histórico completo (Streaming_History_Audio_*.json)
  if ("ms_played" in r) {
    if (r.spotify_episode_uri || r.episode_name) return null; // podcasts ficam de fora
    const nome = texto(r.master_metadata_track_name);
    const ms = Number(r.ms_played);
    const fim = paraIso(r.ts);
    if (!nome || !fim || !Number.isFinite(ms) || ms < MINIMO_MS) return null;
    return {
      fim,
      ms: Math.round(ms),
      idFaixa: idDaUri(r.spotify_track_uri),
      nome,
      artista: texto(r.master_metadata_album_artist_name),
      album: texto(r.master_metadata_album_album_name),
    };
  }

  // Histórico básico (StreamingHistory*.json)
  if ("msPlayed" in r) {
    const nome = texto(r.trackName);
    const ms = Number(r.msPlayed);
    const fim = paraIso(r.endTime);
    if (!nome || !fim || !Number.isFinite(ms) || ms < MINIMO_MS) return null;
    return { fim, ms: Math.round(ms), idFaixa: null, nome, artista: texto(r.artistName), album: null };
  }

  return null;
}

/** Aceita o conteúdo já lido de um arquivo JSON do Spotify e devolve só o que serve. */
export function extrairReproducoes(conteudo: unknown): { validas: ReproducaoImportada[]; ignoradas: number } {
  if (!Array.isArray(conteudo)) return { validas: [], ignoradas: 0 };
  const validas: ReproducaoImportada[] = [];
  for (const item of conteudo) {
    const r = converter(item);
    if (r) validas.push(r);
  }
  return { validas, ignoradas: conteudo.length - validas.length };
}

/** Os arquivos do Spotify que contêm áudio (ignora vídeo, podcasts e dados de conta). */
export function ehArquivoDeHistorico(nome: string): boolean {
  const base = nome.split("/").pop() ?? nome;
  return /^(Streaming_History_Audio_.*|StreamingHistory(_music)?_?\d*)\.json$/i.test(base);
}

export function dividirEmLotes<T>(itens: T[], tamanho: number): T[][] {
  const lotes: T[][] = [];
  for (let i = 0; i < itens.length; i += tamanho) lotes.push(itens.slice(i, i + tamanho));
  return lotes;
}
