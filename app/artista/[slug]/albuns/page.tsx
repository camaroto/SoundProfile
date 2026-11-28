import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { albunsDoArtista, buscarArtista } from "@/lib/catalogo";
import { api } from "@/lib/api";
import { CartaoAlbum, Container, EstadoVazio, HeroItem, TituloSecao } from "@/app/components/ui";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const artista = await buscarArtista((await params).slug);
  return artista ? { title: `Álbuns de ${artista.nome} | SoundProfile` } : {};
}

export default async function AlbunsDoArtistaPage({ params }: Props) {
  const artista = await buscarArtista((await params).slug);
  if (!artista) notFound();

  await api<number>(`/api/spotify/artistas/${artista.idArtista}/albuns/sincronizar`, { method: "POST" }).catch(() => 0);
  const albuns = await albunsDoArtista(artista.idArtista);

  return (
    <main className="min-h-screen bg-[#09090b] text-white selection:bg-violet-500/40">
      <HeroItem imagem={artista.imagem} nome={artista.nome} titulo={`Álbuns de ${artista.nome}`} redondo>
        <p className="mt-3 text-sm text-white/60">
          {albuns.length} {albuns.length === 1 ? "álbum encontrado" : "álbuns encontrados"}
        </p>
        <Link
          href={`/artista/${artista.slug}`}
          className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-violet-300 transition hover:text-white"
        >
          <span aria-hidden="true">←</span> Voltar ao perfil
        </Link>
      </HeroItem>

      <Container className="py-10">
        <section>
          <TituloSecao titulo="Discografia completa" />
          {albuns.length > 0 ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {albuns.map((album) => <CartaoAlbum key={album.idAlbum} album={album} />)}
            </div>
          ) : (
            <EstadoVazio titulo="Nenhum álbum cadastrado" />
          )}
        </section>
      </Container>
    </main>
  );
}
