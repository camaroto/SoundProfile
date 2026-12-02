CREATE TABLE IF NOT EXISTS oauthmusicalestado (
    estado VARCHAR(128) PRIMARY KEY,
    idusuario INTEGER NOT NULL REFERENCES usuario(idusuario) ON DELETE CASCADE,
    plataforma VARCHAR(30) NOT NULL CHECK (plataforma IN ('deezer', 'soundcloud')),
    code_verifier TEXT,
    criadaem TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_oauthmusicalestado_criadaem
    ON oauthmusicalestado (criadaem);
