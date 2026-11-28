-- Biblioteca pessoal: um estado por álbum e por usuário.
CREATE TABLE IF NOT EXISTS BibliotecaAlbum (
  idBiblioteca INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  idUsuario INTEGER NOT NULL REFERENCES Usuario(idUsuario) ON DELETE CASCADE,
  idAlbum INTEGER NOT NULL REFERENCES Album(idAlbum) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL CHECK (status IN ('QUERO_OUVIR', 'OUVINDO', 'JA_OUVI', 'FAVORITO')),
  criadoEm TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizadoEm TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (idUsuario, idAlbum)
);

CREATE INDEX IF NOT EXISTS biblioteca_album_por_usuario_status
  ON BibliotecaAlbum (idUsuario, status, atualizadoEm DESC);

-- Preserva os álbuns que já estavam marcados como favoritos.
INSERT INTO BibliotecaAlbum (idUsuario, idAlbum, status)
SELECT idUsuario, idAlbum, 'FAVORITO'
FROM Favorito
WHERE idAlbum IS NOT NULL
ON CONFLICT (idUsuario, idAlbum) DO NOTHING;
