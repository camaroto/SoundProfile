import { query } from "./db";

export type AvaliacaoDePerfil = {
  idAvaliacaoPerfil: number;
  idAvaliador: number;
  username: string;
  nomeExibicao: string | null;
  avatar: string | null;
  nota: number;
  comentario: string;
  data: Date;
};

export type ResumoAvaliacaoPerfil = {
  media: number | null;
  total: number;
  minha: { nota: number; comentario: string } | null;
  avaliacoes: AvaliacaoDePerfil[];
};

export async function resumoAvaliacaoPerfil(
  idAvaliado: number,
  idAvaliadorAtual: number | null,
): Promise<ResumoAvaliacaoPerfil> {
  const [totais, minha, linhas] = await Promise.all([
    query<{ media: number | null; total: number }>(
      "SELECT AVG(nota)::float8 AS media, COUNT(*)::int AS total FROM AvaliacaoPerfil WHERE idAvaliado = $1",
      [idAvaliado],
    ),
    idAvaliadorAtual === null
      ? Promise.resolve([])
      : query<{ nota: number; comentario: string }>(
          "SELECT nota::float8 AS nota, comentario FROM AvaliacaoPerfil WHERE idAvaliado = $1 AND idAvaliador = $2",
          [idAvaliado, idAvaliadorAtual],
        ),
    query<{
      idavaliacaoperfil: number; idavaliador: number; username: string; nomeexibicao: string | null;
      avatar: string | null; nota: number; comentario: string; criadaem: Date;
    }>(
      `SELECT a.idAvaliacaoPerfil, a.idAvaliador, u.username, p.nomeExibicao, p.avatar,
              a.nota::float8 AS nota, a.comentario, a.criadaEm
         FROM AvaliacaoPerfil a
         JOIN Usuario u ON u.idUsuario = a.idAvaliador
         LEFT JOIN Perfil p ON p.idUsuario = u.idUsuario
        WHERE a.idAvaliado = $1 AND u.status = 'ativa'
        ORDER BY a.criadaEm DESC
        LIMIT 12`,
      [idAvaliado],
    ),
  ]);

  return {
    media: totais[0]?.media ?? null,
    total: totais[0]?.total ?? 0,
    minha: minha[0] ? { nota: minha[0].nota, comentario: minha[0].comentario } : null,
    avaliacoes: linhas.map((a) => ({
      idAvaliacaoPerfil: a.idavaliacaoperfil,
      idAvaliador: a.idavaliador,
      username: a.username,
      nomeExibicao: a.nomeexibicao,
      avatar: a.avatar,
      nota: a.nota,
      comentario: a.comentario,
      data: a.criadaem,
    })),
  };
}

export type RankingPerfil = {
  idUsuario: number;
  username: string;
  nomeExibicao: string | null;
  avatar: string | null;
  media: number;
  total: number;
};

export async function rankingPerfisMaisBemAvaliados(limite = 8): Promise<RankingPerfil[]> {
  const linhas = await query<{
    idusuario: number; username: string; nomeexibicao: string | null; avatar: string | null;
    media: number; total: number;
  }>(
    `SELECT u.idUsuario, u.username, p.nomeExibicao, p.avatar,
            AVG(a.nota)::float8 AS media, COUNT(*)::int AS total
       FROM AvaliacaoPerfil a
       JOIN Usuario u ON u.idUsuario = a.idAvaliado
       LEFT JOIN Perfil p ON p.idUsuario = u.idUsuario
      WHERE u.status = 'ativa'
      GROUP BY u.idUsuario, u.username, p.nomeExibicao, p.avatar
      ORDER BY total DESC, media DESC, u.username ASC
      LIMIT $1`,
    [Math.min(Math.max(limite, 1), 20)],
  );
  return linhas.map((x) => ({
    idUsuario: x.idusuario, username: x.username, nomeExibicao: x.nomeexibicao,
    avatar: x.avatar, media: x.media, total: x.total,
  }));
}

export async function rankingQuemMaisAvaliaPerfis(limite = 8): Promise<(Omit<RankingPerfil, "media"> & { total: number })[]> {
  const linhas = await query<{
    idusuario: number; username: string; nomeexibicao: string | null; avatar: string | null; total: number;
  }>(
    `SELECT u.idUsuario, u.username, p.nomeExibicao, p.avatar, COUNT(*)::int AS total
       FROM AvaliacaoPerfil a
       JOIN Usuario u ON u.idUsuario = a.idAvaliador
       LEFT JOIN Perfil p ON p.idUsuario = u.idUsuario
      WHERE u.status = 'ativa'
      GROUP BY u.idUsuario, u.username, p.nomeExibicao, p.avatar
      ORDER BY total DESC, u.username ASC
      LIMIT $1`,
    [Math.min(Math.max(limite, 1), 20)],
  );
  return linhas.map((x) => ({
    idUsuario: x.idusuario, username: x.username, nomeExibicao: x.nomeexibicao,
    avatar: x.avatar, total: x.total,
  }));
}
