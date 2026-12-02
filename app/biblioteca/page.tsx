import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import { exigirLogin, obterTokenSessao } from "@/lib/sessao";
import { query as dbQuery } from "@/lib/db";
import { alterarPrivacidadeBibliotecaAction } from "./actions";
import AlbumPastaBiblioteca from "./album-pasta";
import AdicionarAlbumBiblioteca from "./adicionar-album";

export const metadata: Metadata = { title: "Minha biblioteca | SoundProfile" };

type AlbumBiblioteca = {
  idAlbum: number;
  slug: string;
  titulo: string;
  artista: string;
  capa: string | null;
  ano: number | null;
  status: "QUERO_OUVIR" | "OUVINDO" | "JA_OUVI";
  favorito: boolean;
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
};

export default async function BibliotecaPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const usuario = await exigirLogin();
  const token = await obterTokenSessao();
  const privacidade = await dbQuery<{ bibliotecapublica: boolean }>("SELECT bibliotecaPublica FROM Perfil WHERE idUsuario = $1", [usuario.idUsuario]);
  const bibliotecaPublica = privacidade[0]?.bibliotecapublica ?? false;
  if (!token) redirect("/login");

  const params = await searchParams;
  const filtro = FILTROS.some((f) => f.id === params.status) ? params.status! : "TODOS";
  const query = filtro === "TODOS" ? "" : `?status=${filtro}`;
  const albuns = await api<AlbumBiblioteca[]>(`/api/biblioteca/albuns${query}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const statusInicial = filtro === "OUVINDO" || filtro === "JA_OUVI" ? filtro : "QUERO_OUVIR";

  return (
    <main className="min-h-screen bg-[#09090b] px-4 py-10 text-white sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-violet-400">Sua coleção musical</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Minha biblioteca</h1>
            <p className="mt-2 text-sm text-white/45">Organize os álbuns que você quer descobrir, está ouvindo ou já conhece.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <form action={alterarPrivacidadeBibliotecaAction} className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
              <input type="hidden" name="publica" value={bibliotecaPublica ? "false" : "true"} />
              <span className="text-sm text-white/60">Biblioteca: <strong className={bibliotecaPublica ? "text-emerald-300" : "text-white"}>{bibliotecaPublica ? "Pública" : "Privada"}</strong></span>
              <button type="submit" className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-violet-500">{bibliotecaPublica ? "Tornar privada" : "Tornar pública"}</button>
            </form>
          <span className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white/60">
            <strong className="text-white">{albuns.length}</strong> {albuns.length === 1 ? "álbum" : "álbuns"}
          </span>
          </div>
        </div>

        <p className="mt-3 text-xs text-white/40">{bibliotecaPublica ? "Outros membros podem acessar sua biblioteca pelo seu perfil." : "Só você pode ver sua biblioteca. Torne-a pública para compartilhar seus álbuns."}</p>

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
            <div className="mt-6 flex flex-col items-center gap-4">
              <Link href="/musica" className="inline-flex rounded-lg bg-violet-600 px-5 py-3 text-sm font-semibold transition hover:bg-violet-500">Explorar músicas</Link>
              {filtro !== "FAVORITO" && (
                <ul className="grid w-full max-w-[180px] grid-cols-1">
                  <AdicionarAlbumBiblioteca statusInicial={statusInicial} />
                </ul>
              )}
            </div>
          </div>
        ) : (
          <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {albuns.map((album) => (
              <AlbumPastaBiblioteca key={album.idAlbum} album={album} />
            ))}
            {filtro !== "FAVORITO" && <AdicionarAlbumBiblioteca statusInicial={statusInicial} />}
          </ul>
        )}
      </div>
    </main>
  );
}
