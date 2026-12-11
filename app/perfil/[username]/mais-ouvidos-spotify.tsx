import Link from "next/link";
import { card } from "@/app/components/ui";
import { api } from "@/lib/api";
import { temMaisOuvidos, type MaisOuvidos } from "@/lib/mais-ouvidos";
import PainelMaisOuvidos from "./painel-mais-ouvidos";

/**
 * Artistas, álbuns e músicas mais ouvidos, calculados a partir das reproduções do Spotify registradas
 * no SoundProfile (conexão, sincronização e histórico importado). Visitantes só veem quando há dados.
 */
export default async function SecaoMaisOuvidosSpotify({ username, ehDono }: { username: string; ehDono: boolean }) {
  const dados = await api<MaisOuvidos>(
    `/api/estatisticas-musicais/publico/${encodeURIComponent(username)}/mais-ouvidos?periodo=tudo`,
  ).catch(() => null);

  if (!temMaisOuvidos(dados)) {
    if (!ehDono) return null;
    return (
      <section className={`${card} p-3 sm:p-4`}>
        <h2 className="font-semibold">Mais ouvidos no Spotify</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/50">
          Seus artistas, álbuns e músicas mais escutados aparecem aqui assim que o SoundProfile registrar o que você
          ouve. Conecte sua conta e, para trazer o que ouviu antes, importe o histórico do Spotify.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/perfil/editar" className="rounded-xl bg-[#1ed760] px-4 py-2.5 text-sm font-semibold text-black hover:bg-[#1fdf64]">
            Conectar Spotify
          </Link>
          <Link href="/perfil/arquivo-musical" className="rounded-xl border border-white/15 px-4 py-2.5 text-sm text-white/75 hover:text-white">
            Importar histórico
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className={`${card} p-3 sm:p-4`}>
      <h2 className="font-semibold">Mais ouvidos no Spotify</h2>
      <p className="mt-1 text-xs text-white/40">Calculado a partir das reproduções do Spotify registradas no SoundProfile.</p>
      <PainelMaisOuvidos username={username} inicial={dados} />
    </section>
  );
}
