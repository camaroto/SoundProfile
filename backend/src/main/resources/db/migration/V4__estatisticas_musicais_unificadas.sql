-- Estrutura unificada para reunir reproduções de diferentes serviços musicais.
-- Cada reprodução guarda sua origem e a qualidade da informação de duração.

CREATE TABLE IF NOT EXISTS conexaoplataforma (
    idusuario INTEGER NOT NULL REFERENCES usuario(idusuario) ON DELETE CASCADE,
    plataforma VARCHAR(30) NOT NULL CHECK (
        plataforma IN ('spotify', 'deezer', 'youtube_music', 'soundcloud')
    ),
    accesstoken TEXT,
    refreshtoken TEXT,
    expiraem TIMESTAMPTZ,
    idusuarioexterno VARCHAR(200),
    nomeusuarioexterno VARCHAR(200),
    conectadaem TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizadaem TIMESTAMPTZ NOT NULL DEFAULT now(),
    ultima_sincronizacao TIMESTAMPTZ,
    cursor_sincronizacao TEXT,
    status_sincronizacao VARCHAR(30) NOT NULL DEFAULT 'pendente',
    erro_sincronizacao TEXT,
    PRIMARY KEY (idusuario, plataforma)
);

-- Migra a conexão Spotify já existente sem alterar o formato dos tokens criptografados.
INSERT INTO conexaoplataforma (
    idusuario, plataforma, accesstoken, refreshtoken, expiraem,
    idusuarioexterno, nomeusuarioexterno, conectadaem, atualizadaem
)
SELECT
    idusuario, 'spotify', accesstoken, refreshtoken, expiraem,
    spotifyuserid, nomespotify, conectadaem, atualizadaem
FROM spotifyconexao
ON CONFLICT (idusuario, plataforma) DO NOTHING;

CREATE TABLE IF NOT EXISTS reproducaomusical (
    id BIGSERIAL PRIMARY KEY,
    idusuario INTEGER NOT NULL REFERENCES usuario(idusuario) ON DELETE CASCADE,
    plataforma VARCHAR(30) NOT NULL CHECK (
        plataforma IN ('spotify', 'deezer', 'youtube_music', 'soundcloud')
    ),
    chave_evento VARCHAR(300) NOT NULL,
    idfaixaexterna VARCHAR(300),
    nomefaixa VARCHAR(500) NOT NULL,
    nomeartista VARCHAR(500),
    nomealbum VARCHAR(500),
    imagemcapa TEXT,
    urlfaixa TEXT,
    datareproducao TIMESTAMPTZ NOT NULL,
    duracao_ms BIGINT,
    ouvido_ms BIGINT,
    precisao_duracao VARCHAR(20) NOT NULL DEFAULT 'desconhecida' CHECK (
        precisao_duracao IN ('exata', 'estimada', 'desconhecida')
    ),
    origem_registro VARCHAR(30) NOT NULL DEFAULT 'api' CHECK (
        origem_registro IN ('api', 'importacao', 'player')
    ),
    criadoem TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_reproducao_origem UNIQUE (idusuario, plataforma, chave_evento),
    CONSTRAINT ck_reproducao_duracao CHECK (
        (duracao_ms IS NULL OR duracao_ms >= 0)
        AND (ouvido_ms IS NULL OR ouvido_ms >= 0)
    )
);

CREATE INDEX IF NOT EXISTS idx_reproducao_usuario_data
    ON reproducaomusical (idusuario, datareproducao DESC);

CREATE INDEX IF NOT EXISTS idx_reproducao_usuario_plataforma_data
    ON reproducaomusical (idusuario, plataforma, datareproducao DESC);

CREATE INDEX IF NOT EXISTS idx_reproducao_usuario_faixa
    ON reproducaomusical (idusuario, nomefaixa, nomeartista);

-- Guarda execuções e falhas sem apagar o último cursor confirmado.
CREATE TABLE IF NOT EXISTS sincronizacaomusical (
    id BIGSERIAL PRIMARY KEY,
    idusuario INTEGER NOT NULL REFERENCES usuario(idusuario) ON DELETE CASCADE,
    plataforma VARCHAR(30) NOT NULL CHECK (
        plataforma IN ('spotify', 'deezer', 'youtube_music', 'soundcloud')
    ),
    iniciadaem TIMESTAMPTZ NOT NULL DEFAULT now(),
    concluidaem TIMESTAMPTZ,
    reproducoes_importadas INTEGER NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'iniciada' CHECK (
        status IN ('iniciada', 'concluida', 'parcial', 'falhou')
    ),
    mensagem TEXT
);

CREATE INDEX IF NOT EXISTS idx_sincronizacao_usuario_data
    ON sincronizacaomusical (idusuario, iniciadaem DESC);
