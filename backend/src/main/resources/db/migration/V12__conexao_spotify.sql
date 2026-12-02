-- Conexão individual de cada usuário com sua conta Spotify.
CREATE TABLE IF NOT EXISTS SpotifyConexaoEstado (
  estado CHAR(64) PRIMARY KEY,
  idUsuario INTEGER NOT NULL REFERENCES Usuario(idUsuario) ON DELETE CASCADE,
  criadaEm TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS spotify_estado_por_data ON SpotifyConexaoEstado (criadaEm);

CREATE TABLE IF NOT EXISTS SpotifyConexao (
  idUsuario INTEGER PRIMARY KEY REFERENCES Usuario(idUsuario) ON DELETE CASCADE,
  accessToken TEXT NOT NULL,
  refreshToken TEXT NOT NULL,
  expiraEm TIMESTAMPTZ NOT NULL,
  spotifyUserId VARCHAR(100),
  nomeSpotify VARCHAR(200),
  conectadaEm TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizadaEm TIMESTAMPTZ NOT NULL DEFAULT now()
);
