import Link from "next/link";
import { redirect } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { exigirLogin, obterTokenSessao } from "@/lib/sessao";

type FaixaSpotify = {
  id: string;
  name: string;
  duration_ms: number;
  artists?: { name: string }[];
  album?: { images?: { url: string }[] };
};
type ListaSpotify = { items?: FaixaSpotify[] };
type ArtistaSpotify = { id: string; name: string; images?: { url: string }[]; genres?: string[] };
type ListaArtistasSpotify = { items?: ArtistaSpotify[] };
type RecenteSpotify = { track: FaixaSpotify; played_at: string };
type EstatisticasSpotify = {
  quatroSemanas: ListaSpotify;
  seisMeses: ListaSpotify;
  umAno: ListaSpotify;
  artistasQuatroSemanas: ListaArtistasSpotify;
  artistasSeisMeses: ListaArtistasSpotify;
  artistasUmAno: ListaArtistasSpotify;
  recentes: { items?: RecenteSpotify[] };
};

const duracao = (ms: number) => {
  const min = Math.floor(ms / 60000);
  const seg = Math.floor((ms % 60000) / 1000);
  return `${min}:${String(seg).padStart(2, "0")}`;
};

function ListaArtistas({ titulo, itens }: { titulo: string; itens?: ArtistaSpotify[] }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <h2 className="mb-4 text-lg font-semibold">{titulo}</h2>
      {!itens?.length ? <p className="text-sm text-white/45">Ainda não há dados suficientes.</p> : (
        <ol className="space-y-3">
          {itens.map((artista, i) => (
            <li key={artista.id} className="flex items-center gap-3">
              <span className="w-5 text-sm tabular-nums text-white/35">{i + 1}</span>
              {artista.images?.[0]?.url ? <img src={artista.images[0].url} alt="" className="h-11 w-11 rounded-full object-cover" /> : <div className="h-11 w-11 rounded-full bg-white/10" />}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{artista.name}</p>
                <p className="truncate text-xs text-white/45">{artista.genres?.slice(0, 2).join(" · ") || "Artista"}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function ListaFaixas({ titulo, itens }: { titulo: string; itens?: FaixaSpotify[] }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <h2 className="mb-4 text-lg font-semibold">{titulo}</h2>
      {!itens?.length ? <p className="text-sm text-white/45">Ainda não há dados suficientes.</p> : (
        <ol className="space-y-3">
          {itens.map((faixa, i) => (
            <li key={faixa.id} className="flex items-center gap-3">
              <span className="w-5 text-sm tabular-nums text-white/35">{i + 1}</span>
              {faixa.album?.images?.[0]?.url ? <img src={faixa.album.images[0].url} alt="" className="h-11 w-11 rounded-lg object-cover" /> : <div className="h-11 w-11 rounded-lg bg-white/10" />}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{faixa.name}</p>
                <p className="truncate text-xs text-white/45">{faixa.artists?.map(a => a.name).join(", ")}</p>
              </div>
              <span className="text-xs tabular-nums text-white/35">{duracao(faixa.duration_ms)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default async function EstatisticasMusicaisPage() {
  await exigirLogin();
  const token = await obterTokenSessao();
  if (!token) redirect("/login");

  let dados: EstatisticasSpotify;
  try {
    dados = await api<EstatisticasSpotify>("/api/spotify/conectar/estatisticas", {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch (erro) {
    const codigo = erro instanceof ApiError ? erro.codigo : null;
    const naoConectado = !(erro instanceof ApiError) || codigo === "SPOTIFY_NAO_CONECTADO" || erro.status === 409;
    const precisaReconectar = codigo === "SPOTIFY_RECONECTAR" || codigo === "SPOTIFY_SEM_PERMISSAO";
    return (
      <main className="min-h-screen bg-[#08070d] px-4 py-12 text-white">
        <div className="mx-auto max-w-3xl rounded-2xl border border-white/10 bg-white/[0.03] p-7 text-center">
          <h1 className="text-2xl font-semibold">
            {naoConectado ? "Conecte seu Spotify" : precisaReconectar ? "Reconecte seu Spotify" : "Não foi possível carregar agora"}
          </h1>
          <p className="mt-2 text-sm text-white/55">
            {naoConectado
              ? "Vincule sua conta para liberar suas estatísticas musicais."
              : erro instanceof ApiError ? erro.message : "Tente novamente em instantes."}
          </p>
          {(naoConectado || precisaReconectar) && (
            <Link href="/api/spotify/conectar" className="mt-5 inline-flex rounded-xl bg-[#1ed760] px-5 py-3 text-sm font-semibold text-black">
              {naoConectado ? "Conectar Spotify" : "Reconectar Spotify"}
            </Link>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#08070d] px-4 py-10 text-white">
      <div className="mx-auto max-w-5xl">
        <Link href="/perfil/editar" className="text-sm text-violet-300 hover:underline">← Configurações do perfil</Link>
        <h1 className="mt-4 text-3xl font-semibold">Estatísticas musicais</h1>
        <p className="mt-2 text-sm text-white/50">Seus rankings de preferência fornecidos pelo Spotify. Eles não representam contagens exatas de reproduções.</p>
        <div className="mt-7 grid gap-5 lg:grid-cols-3">
          <ListaFaixas titulo="Últimas 4 semanas" itens={dados.quatroSemanas?.items} />
          <ListaFaixas titulo="Últimos 6 meses" itens={dados.seisMeses?.items} />
          <ListaFaixas titulo="Último ano" itens={dados.umAno?.items} />
        </div>
        <h2 className="mb-3 mt-8 text-xl font-semibold">Artistas mais ouvidos</h2>
        <div className="grid gap-5 lg:grid-cols-3">
          <ListaArtistas titulo="Últimas 4 semanas" itens={dados.artistasQuatroSemanas?.items} />
          <ListaArtistas titulo="Últimos 6 meses" itens={dados.artistasSeisMeses?.items} />
          <ListaArtistas titulo="Último ano" itens={dados.artistasUmAno?.items} />
        </div>
        <section className="mt-7 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <h2 className="text-lg font-semibold">Reproduções recentes</h2>
          <p className="mb-4 mt-1 text-xs text-white/40">O Spotify disponibiliza uma janela limitada do histórico recente.</p>
          {!dados.recentes?.items?.length ? <p className="text-sm text-white/45">Nenhuma reprodução recente disponível.</p> : (
            <ul className="space-y-3">
              {dados.recentes.items.map((item, i) => (
                <li key={item.track.id + item.played_at + i} className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{item.track.name}</p>
                    <p className="truncate text-xs text-white/45">{item.track.artists?.map(a => a.name).join(", ")}</p>
                  </div>
                  <time className="shrink-0 text-xs text-white/35">{new Date(item.played_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</time>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
