import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { query } from "@/lib/db";

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  return { title: `Biblioteca de @${username} | SoundProfile` };
}

export default async function BibliotecaPublicaPage({ params }: Props) {
  const { username } = await params;
  const perfil = await query<{ username: string; nomeexibicao: string | null; avatar: string | null }>(
    `SELECT u.username, p.nomeExibicao, p.avatar
       FROM Usuario u
       JOIN Perfil p ON p.idUsuario = u.idUsuario
      WHERE LOWER(u.username) = LOWER($1) AND u.status = 'ativa' AND p.bibliotecaPublica = true`,
    [username],
  );
  if (!perfil[0]) notFound();

  const albuns = await query<{
    slug: string; titulo: string; artista: string; capa: string | null; ano: number | null; status: string;
  }>(
    `SELECT a.slug, a.titulo, ar.nome AS artista, a.capa, a.ano::int AS ano, b.status
       FROM Usuario u
       JOIN BibliotecaAlbum b ON b.idUsuario = u.idUsuario
       JOIN Album a ON a.idAlbum = b.idAlbum
       JOIN Artista ar ON ar.idArtista = a.idArtista
      WHERE LOWER(u.username) = LOWER($1) AND u.status = 'ativa'
      ORDER BY b.atualizadoEm DESC, LOWER(a.titulo)`,
    [username],
  );

  const nome = perfil[0].nomeexibicao || perfil[0].username;
  const statusNome: Record<string, string> = {
    QUERO_OUVIR: "Quero ouvir",
    OUVINDO: "Ouvindo",
    JA_OUVI: "Já ouvi",
    FAVORITO: "Favorito",
  };

  return (
    <main className="min-h-screen bg-[#09090b] px-4 py-10 text-white sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <Link href={`/perfil/${perfil[0].username}`} className="text-sm text-violet-300 transition hover:text-violet-200">
          ← Voltar ao perfil
        </Link>
        <div className="mt-6 flex items-center gap-4">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border border-violet-400/30 bg-violet-950">
            {perfil[0].avatar ? <img src={perfil[0].avatar} alt={`Avatar de ${nome}`} className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-xl font-semibold text-violet-200">{nome[0]?.toUpperCase()}</span>}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-violet-400">Coleção compartilhada</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">{nome}</h1>
            <p className="mt-1 text-sm text-white/45">@{perfil[0].username} · {albuns.length} {albuns.length === 1 ? "álbum" : "álbuns"}</p>
          </div>
        </div>

        {albuns.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-white/10 bg-white/[0.025] px-6 py-16 text-center">
            <p className="text-lg font-semibold">Biblioteca vazia</p>
            <p className="mt-2 text-sm text-white/45">Este membro ainda não adicionou álbuns à biblioteca.</p>
          </div>
        ) : (
          <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {albuns.map((album) => (
              <li key={album.slug} className="group min-w-0 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3 transition hover:-translate-y-1 hover:border-violet-400/30 hover:bg-white/[0.045]">
                <Link href={`/album/${album.slug}`} className="block">
                  <div className="aspect-square overflow-hidden rounded-xl bg-gradient-to-br from-violet-950 to-neutral-900">
                    {album.capa ? <img src={album.capa} alt={`Capa de ${album.titulo}`} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center text-4xl text-violet-300/60">♫</div>}
                  </div>
                  <p className="mt-3 truncate text-sm font-semibold group-hover:text-violet-300">{album.titulo}</p>
                  <p className="mt-1 truncate text-xs text-white/45">{album.artista}{album.ano ? ` · ${album.ano}` : ""}</p>
                </Link>
                <span className="mt-3 inline-flex rounded-full bg-violet-500/10 px-2.5 py-1 text-[11px] text-violet-300">{statusNome[album.status] || "Na biblioteca"}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
