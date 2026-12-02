import { query, transacao } from "./db";
import { idDaUrl, inserirImagem } from "./imagens";
import { lerBalao, lerEnfeite, lerMoldura, type IdBalao, type IdEnfeite, type IdMoldura } from "./molduras";

export type Perfil = {
  idUsuario: number;
  username: string;
  dataCadastro: Date;
  nomeExibicao: string | null;
  localizacao: string | null;
  biografia: string;
  avatar: string | null;
  banner: string | null;
  moldura: IdMoldura | null;
  balao: IdBalao | null;
  enfeite: IdEnfeite | null;
  bannerPosX: number;
  bannerPosY: number;
  bannerZoom: number;
  bibliotecaPublica: boolean;
};

export async function buscarPerfil(username: string): Promise<Perfil | null> {
  const linhas = await query<{
    idusuario: number;
    username: string;
    datacadastro: Date;
    nomeexibicao: string | null;
    localizacao: string | null;
    biografia: string;
    avatar: string | null;
    banner: string | null;
    moldura: string | null;
    balao: string | null;
    enfeite: string | null;
    bannerposx: number;
    bannerposy: number;
    bannerzoom: number;
    bibliotecapublica: boolean;
  }>(
    `SELECT u.idUsuario, u.username, u.dataCadastro, p.nomeExibicao, p.localizacao,
            p.biografia, p.avatar, p.banner, p.moldura, p.balao, p.enfeite, p.bannerPosX, p.bannerPosY, p.bannerZoom, p.bibliotecaPublica
       FROM Usuario u
       JOIN Perfil p ON p.idUsuario = u.idUsuario
      WHERE LOWER(u.username) = LOWER($1) AND u.status = 'ativa'`,
    [username],
  );
  const l = linhas[0];
  if (!l) return null;
  return {
    idUsuario: l.idusuario,
    username: l.username,
    dataCadastro: l.datacadastro,
    nomeExibicao: l.nomeexibicao,
    localizacao: l.localizacao,
    biografia: l.biografia,
    avatar: l.avatar,
    banner: l.banner,
    moldura: lerMoldura(l.moldura),
    balao: lerBalao(l.balao),
    enfeite: lerEnfeite(l.enfeite),
    bannerPosX: l.bannerposx ?? 50,
    bannerPosY: l.bannerposy ?? 50,
    bannerZoom: l.bannerzoom ?? 100,
    bibliotecaPublica: l.bibliotecapublica ?? false,
  };
}

// Para cada imagem: undefined = manter, null = remover, Buffer = trocar.
export type MudancaImagem = Buffer | null | undefined;

// Aba "Perfil": só os textos.
export type DadosPerfil = {
  nomeExibicao: string | null;
  localizacao: string | null;
  biografia: string;
};

export async function atualizarDadosPerfil(idUsuario: number, dados: DadosPerfil): Promise<void> {
  await query(
    "UPDATE Perfil SET nomeExibicao = $2, localizacao = $3, biografia = $4 WHERE idUsuario = $1",
    [idUsuario, dados.nomeExibicao, dados.localizacao, dados.biografia],
  );
}

// Aba "Personalização": foto, banner, moldura e balão.
export type DadosPersonalizacao = {
  avatar: MudancaImagem;
  banner: MudancaImagem;
  moldura: IdMoldura | null;
  balao: IdBalao | null;
  enfeite: IdEnfeite | null;
  bannerPosX: number;
  bannerPosY: number;
  bannerZoom: number;
};

// Tudo numa transação: ou a personalização inteira é atualizada, ou nada muda.
// As imagens antigas são apagadas para não acumular lixo no banco.
export async function atualizarPersonalizacao(idUsuario: number, dados: DadosPersonalizacao): Promise<void> {
  await transacao(async (client) => {
    const atual = (
      await client.query<{ avatar: string | null; banner: string | null }>(
        "SELECT avatar, banner FROM Perfil WHERE idUsuario = $1 FOR UPDATE",
        [idUsuario],
      )
    ).rows[0];

    let avatar = atual.avatar;
    let banner = atual.banner;
    const antigas: (string | null)[] = [];

    if (dados.avatar !== undefined) {
      antigas.push(atual.avatar);
      avatar = dados.avatar ? await inserirImagem(client, dados.avatar) : null;
    }
    if (dados.banner !== undefined) {
      antigas.push(atual.banner);
      banner = dados.banner ? await inserirImagem(client, dados.banner) : null;
    }

    await client.query(
      "UPDATE Perfil SET avatar = $2, banner = $3, moldura = $4, balao = $5, enfeite = $6, bannerPosX = $7, bannerPosY = $8, bannerZoom = $9 WHERE idUsuario = $1",
      [idUsuario, avatar, banner, dados.moldura, dados.balao, dados.enfeite, dados.bannerPosX, dados.bannerPosY, dados.bannerZoom],
    );

    for (const url of antigas) {
      const id = idDaUrl(url);
      if (id) await client.query("DELETE FROM Imagem WHERE idImagem = $1", [id]);
    }
  });
}
