import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import { exigirLogin, obterTokenSessao } from "@/lib/sessao";
import { removerAlbumBibliotecaAction, salvarAlbumBibliotecaAction } from "./actions";

export const metadata: Metadata = { title: "Minha biblioteca | SoundProfile" };

type AlbumBiblioteca = {
  idAlbum: number;
  slug: string;
  titulo: string;
  artista: string;
  capa: string | null;
  ano: number | null;
  status: "QUERO_OUVIR" | "OUVINDO" | "JA_OUVI" | "FAVORITO";
  atualizadoEm: string;
};

const FILTROS = [
  { id: "TODOS", nome: "Tudo" },
  { id: "QUERO_OUVIR", nome: "Quero ouvir" },
  { id: "OUVINDO", nome: "Ouvindo" },
  { id: "JA_OUVI", nome: "Já ouvi" },
  { id: "FAVORITO", nome: "Favoritos" },
] as const;

const NOMES: Record<AlbumBiblioteca["status"], string> = {
  QUERO_OUVIR: "Quero ouvir",
  OUVINDO: "Ouvindo",
  JA_OUVI: "Já ouvi",
  FAVORITO: "Favorito",
};

export default async function BibliotecaPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await exigirLogin();
  const token = await obterTokenSessao();
  if (!token) redirect("/login");

  const params = await searchParams;
  const filtro = FILTROS.some((f) => f.id === params.status) ? params.status! : "TODOS";
  const query = filtro === "TODOS" ? "" : `?status=${filtro}`;
  const albuns = await api<AlbumBiblioteca[]>(`/api/biblioteca/albuns${query}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  return (
    <main className="min-h-screen bg-[#09090b] px-4 py-10 text-white sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-violet-400">Sua coleção musical</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Minha biblioteca</h1>
            <p className="mt-2 text-sm text-white/45">Organize os álbuns que você quer descobrir, está ouvindo ou já conhece.</p>
          </div>
          <span className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white/60">
            <strong className="text-white">{albuns.length}</strong> {albuns.length === 1 ? "álbum" : "álbuns"}
          </span>
        </div>

        <nav aria-label="Filtrar biblioteca" className="mt-8 flex gap-2 overflow-x-auto border-b border-white/10 pb-4">
          {FILTROS.map((f) => (
            <Link
              key={f.id}
              href={f.id === "TODOS" ? "/biblioteca" : `/biblioteca?status=${f.id}`}
              aria-current={filtro === f.id ? "page" : undefined}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm transition ${filtro === f.id
                ? "border-violet-400/40 bg-violet-500/20 text-white"
                : "border-white/10 text-white/55 hover:border-violet-400/30 hover:text-white"}`}
            >
              {f.nome}
            </Link>
          ))}
        </nav>

        {albuns.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-white/10 bg-white/[0.025] px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10 text-2xl text-violet-300">♫</div>
            <h2 className="mt-5 text-xl font-semibold">{filtro === "TODOS" ? "Sua biblioteca está vazia" : "Nenhum álbum nesta categoria"}</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-white/45">
              {filtro === "TODOS"
                ? "Explore os álbuns do SoundProfile e salve aqueles que fazem parte da sua jornada musical."
                : "Quando você adicionar álbuns a esta categoria, eles aparecerão aqui."}
            </p>
            <Link href="/musica" className="mt-6 inline-flex rounded-lg bg-violet-600 px-5 py-3 text-sm font-semibold transition hover:bg-violet-500">Explorar músicas</Link>
          </div>
        ) : (
          <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {albuns.map((album) => (
              <li key={album.idAlbum} className="group min-w-0 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3 transition hover:-translate-y-1 hover:border-violet-400/30 hover:bg-white/[0.045]">
                <Link href={`/album/${album.slug}`} className="block">
                  <div className="aspect-square overflow-hidden rounded-xl bg-gradient-to-br from-violet-950 to-neutral-900">
                    {album.capa ? (
                      <img src={album.capa} alt={`Capa de ${album.titulo}`} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-4xl text-violet-300/60">♫</div>
                    )}
                  </div>
                  <p className="mt-3 truncate text-sm font-semibold group-hover:text-violet-300">{album.titulo}</p>
                  <p className="mt-1 truncate text-xs text-white/45">{album.artista}{album.ano ? ` · ${album.ano}` : ""}</p>
                </Link>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-violet-500/10 px-2.5 py-1 text-[11px] text-violet-300">{NOMES[album.status]}</span>
                  <form action={removerAlbumBibliotecaAction}>
                    <input type="hidden" name="idAlbum" value={album.idAlbum} />
                    <button type="submit" className="text-xs text-white/35 transition hover:text-red-300">Remover</button>
                  </form>
                </div>

                <form action={salvarAlbumBibliotecaAction} className="mt-3 flex gap-1.5">
                  <input type="hidden" name="idAlbum" value={album.idAlbum} />
                  <select name="status" defaultValue={album.status} aria-label={`Alterar status de ${album.titulo}`} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-neutral-900 px-2 py-2 text-[11px] text-white outline-none focus:border-violet-500">
                    <option value="QUERO_OUVIR">Quero ouvir</option>
                    <option value="OUVINDO">Ouvindo</option>
                    <option value="JA_OUVI">Já ouvi</option>
                    <option value="FAVORITO">Favorito</option>
                  </select>
                  <button type="submit" aria-label={`Salvar status de ${album.titulo}`} className="rounded-lg border border-white/10 px-2.5 text-xs text-white/70 transition hover:border-violet-400/40 hover:text-white">OK</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
