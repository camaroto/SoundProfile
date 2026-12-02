-- Tokens individuais do Spotify. Os tokens são criptografados pela aplicação antes de serem gravados.
CREATE TABLE IF NOT EXISTS SpotifyOAuthEstado (
  estado VARCHAR(100) PRIMARY KEY,
  idUsuario INTEGER NOT NULL REFERENCES Usuario(idUsuario) ON DELETE CASCADE,
  expiraEm TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS spotify_oauth_estado_expiracao
  ON SpotifyOAuthEstado (expiraEm);

CREATE TABLE IF NOT EXISTS SpotifyConta (
  idUsuario INTEGER PRIMARY KEY REFERENCES Usuario(idUsuario) ON DELETE CASCADE,
  spotifyId VARCHAR(100) NOT NULL,
  nomeExibicao TEXT,
  accessToken TEXT NOT NULL,
  refreshToken TEXT NOT NULL,
  expiraEm TIMESTAMPTZ NOT NULL,
  conectadaEm TIMESTAMPTZ NOT NULL DEFAULT now()
);
