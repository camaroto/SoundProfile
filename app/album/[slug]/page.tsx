import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buscarAlbum, faixasDoAlbum } from "@/lib/catalogo";
import { api } from "@/lib/api";
import { carregarDadosItem } from "@/lib/pagina-item";
import { obterUsuarioLogado } from "@/lib/sessao";
import { ColunaAvaliacao, SecaoAvaliacoes } from "@/app/components/avaliacoes";
import { card, ChipsGenero, Container, EstadoVazio, HeroItem, LinhaMusica, MediaDestaque, TituloSecao } from "@/app/components/ui";
import SeletorStatusBiblioteca from "@/app/biblioteca/seletor-status";
import { BotaoFavorito } from "@/app/components/avaliacoes";
import { botaoPrimarioHero } from "@/app/components/botoes-acao";
import { statusAlbumNaBiblioteca } from "@/lib/biblioteca-status";
import CompartilharItem from "@/app/components/social/compartilhar-item";
import { listarSeguidores } from "@/lib/seguidores";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const album = await buscarAlbum((await params).slug);
  return album ? { title: `${album.titulo}, ${album.artista} | SoundProfile` } : {};
}

export default async function AlbumPage({ params }: Props) {
  const album = await buscarAlbum((await params).slug);
  if (!album) notFound();

  const usuario = await obterUsuarioLogado();

  // Antes de listar, completa no banco as faixas que ainda faltam no Spotify.
  await api<number>(
    `/api/spotify/albuns/${album.idAlbum}/faixas/sincronizar`,
    { method: "POST" },
  ).catch((erro) => {
    console.error("Não foi possível sincronizar as faixas do álbum:", erro);
    return 0;
  });

  const [faixas, dados, seguidores, statusBiblioteca] = await Promise.all([
    faixasDoAlbum(album.idAlbum),
    carregarDadosItem("album", album.idAlbum, usuario?.idUsuario ?? null),
    usuario ? listarSeguidores(usuario.idUsuario) : Promise.resolve([]),
    usuario ? statusAlbumNaBiblioteca(usuario.idUsuario, album.idAlbum) : Promise.resolve(null),
  ]);

  return (
    <main className="min-h-screen bg-[#09090b] text-white selection:bg-violet-500/40">
      <HeroItem imagem={album.capa} nome={album.titulo} titulo={album.titulo}>
        <p className="mt-2 text-lg text-white/70">
          <Link href={`/artista/${album.artistaSlug}`} className="font-medium text-white hover:text-violet-300">{album.artista}</Link>
          {album.ano && <span className="ml-3 text-white/45">{album.ano}</span>}
        </p>
        <div className="mt-3"><ChipsGenero generos={album.generos} /></div>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
          <MediaDestaque media={dados.stats.media} total={dados.stats.total} />
          <div className="flex flex-wrap items-center gap-3">
            <a href="#sua-avaliacao" className={botaoPrimarioHero}>
              {dados.minha ? "Ver sua avaliação" : "Avaliar este álbum"}
            </a>
            {usuario && (
              <>
                <SeletorStatusBiblioteca idAlbum={album.idAlbum} statusInicial={statusBiblioteca} titulo={album.titulo} />
                <BotaoFavorito tipo="album" idItem={album.idAlbum} favorito={dados.favorito} />
                <CompartilharItem tipo="album" slug={album.slug} titulo={album.titulo} subtitulo={album.artista} seguidores={seguidores} />
              </>
            )}
          </div>
        </div>
      </HeroItem>

      <Container className="grid gap-8 py-10 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-10">
          <section aria-labelledby="faixas">
            <TituloSecao titulo="Faixas" />
            {faixas.length > 0 ? (
              <ol id="faixas" className={`${card} overflow-hidden`}>
                {faixas.map((f) => <LinhaMusica key={f.idMusica} musica={f} mostrarNumero />)}
              </ol>
            ) : (
              <EstadoVazio titulo="Nenhuma faixa cadastrada" texto="As faixas deste álbum ainda não foram adicionadas." />
            )}
          </section>

          <section>
            <TituloSecao titulo="Avaliações da comunidade" />
            <SecaoAvaliacoes tipo="album" idItem={album.idAlbum} avaliacoes={dados.avaliacoes} usuarioId={usuario?.idUsuario ?? null} ehAdmin={usuario?.role === "admin"} />
          </section>
        </div>

        <ColunaAvaliacao tipo="album" idItem={album.idAlbum} nomeItem="este álbum" stats={dados.stats} minha={dados.minha} favorito={dados.favorito} usuarioId={usuario?.idUsuario ?? null} mostrarFavorito={false} />
      </Container>
    </main>
  );
}
