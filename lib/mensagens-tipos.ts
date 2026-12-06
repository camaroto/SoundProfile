// Tipos compartilhados entre servidor e navegador. Sem imports de servidor
// aqui: componentes de cliente podem importar este arquivo com segurança.

export const MAX_TEXTO_MENSAGEM = 2000;

export type ConteudoCompartilhado = { tipo: "musica" | "album" | "artista"; titulo: string; artista: string; capa: string | null; url: string };

export type MensagemDto = {
  idMensagem: number;
  idAutor: number;
  texto: string;
  enviadaEm: string; // ISO 8601
  resposta?: { idMensagem: number; idAutor: number; texto: string } | null;
  conteudo?: ConteudoCompartilhado | null;
};

export type ResultadoEnvio = { ok: true; mensagem: MensagemDto } | { ok: false; erro: string };
