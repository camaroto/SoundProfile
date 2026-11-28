// Tipo compartilhado entre a rota /api/sugestoes (servidor) e o campo de busca (navegador).
export type Sugestao = {
  tipo: "musica" | "artista";
  titulo: string;
  subtitulo: string;
  imagem: string | null;
  href: string;
  // true quando a música só existe no Spotify (ainda não está no catálogo do SoundProfile)
  spotify: boolean;
};
