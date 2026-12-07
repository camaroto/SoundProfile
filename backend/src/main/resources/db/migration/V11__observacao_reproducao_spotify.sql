-- Observações periódicas do player Spotify para medir intervalos realmente acompanhados.
CREATE TABLE IF NOT EXISTS spotifyobservacaoreproducao (
    idusuario INTEGER PRIMARY KEY REFERENCES usuario(idusuario) ON DELETE CASCADE,
    idfaixaexterna VARCHAR(300) NOT NULL,
    progresso_ms BIGINT NOT NULL,
    observadoem TIMESTAMPTZ NOT NULL,
    tocando BOOLEAN NOT NULL DEFAULT false
);
