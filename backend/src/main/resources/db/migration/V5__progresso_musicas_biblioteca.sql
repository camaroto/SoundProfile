-- Progresso individual das músicas dentro da biblioteca.
CREATE TABLE IF NOT EXISTS BibliotecaMusica (
  idBibliotecaMusica INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  idUsuario INTEGER NOT NULL REFERENCES Usuario(idUsuario) ON DELETE CASCADE,
  idAlbum INTEGER NOT NULL REFERENCES Album(idAlbum) ON DELETE CASCADE,
  idMusica INTEGER NOT NULL REFERENCES Musica(idMusica) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL CHECK (status IN ('QUERO_OUVIR', 'JA_OUVI')),
  criadoEm TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizadoEm TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (idUsuario, idMusica)
);

CREATE INDEX IF NOT EXISTS biblioteca_musica_por_album
  ON BibliotecaMusica (idUsuario, idAlbum, status);
