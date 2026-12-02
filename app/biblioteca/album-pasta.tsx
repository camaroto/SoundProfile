"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { favoritarAction } from "@/app/avaliacoes/actions";
import BotaoCompartilhar from "@/app/components/social/botao-compartilhar";
import SeletorStatusBiblioteca from "./seletor-status";
import { listarMusicasBibliotecaAction, salvarMusicaBibliotecaAction, removerMusicaBibliotecaAction, type MusicaDaBiblioteca } from "./actions";

type StatusAlbum = "QUERO_OUVIR" | "OUVINDO" | "JA_OUVI";

type Props = {
  album: {
    idAlbum: number;
    slug: string;
    titulo: string;
    artista: string;
    capa: string | null;
    ano: number | null;
    status: StatusAlbum;
    favorito: boolean;
  };
};

export default function AlbumPastaBiblioteca({ album }: Props) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [faixas, setFaixas] = useState<MusicaDaBiblioteca[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState<number | null>(null);
  const [erro, setErro] = useState("");

  async function alternar() {
    if (aberto) {
      setAberto(false);
      return;
    }
    setAberto(true);
    if (faixas.length > 0) return;
    setCarregando(true);
    setErro("");
    try {
      setFaixas(await listarMusicasBibliotecaAction(album.idAlbum));
    } catch {
      setErro("Não foi possível carregar as músicas deste álbum.");
    } finally {
      setCarregando(false);
    }
  }

  async function alterar(faixa: MusicaDaBiblioteca, valor: string) {
    if (valor !== "" && valor !== "QUERO_OUVIR" && valor !== "JA_OUVI") return;
    setSalvando(faixa.idMusica);
    setErro("");
    try {
      if (valor === "") await removerMusicaBibliotecaAction(faixa.idMusica);
      else await salvarMusicaBibliotecaAction(faixa.idMusica, valor);
      setFaixas((atuais) => atuais.map((item) =>
        item.idMusica === faixa.idMusica ? { ...item, status: valor === "" ? null : valor } : item
      ));
      router.refresh();
    } catch {
      setErro("Não foi possível salvar o progresso desta música.");
    } finally {
      setSalvando(null);
    }
  }

  return (
    <li className="group min-w-0 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3 transition hover:border-violet-400/30 hover:bg-white/[0.045]">
      <Link href={`/album/${album.slug}`} className="block">
        <div className="aspect-square overflow-hidden rounded-xl bg-gradient-to-br from-violet-950 to-neutral-900">
          {album.capa ? <img src={album.capa} alt={`Capa de ${album.titulo}`} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center text-4xl text-violet-300/60">♫</div>}
        </div>
        <p className="mt-3 truncate text-sm font-semibold group-hover:text-violet-300">{album.titulo}</p>
        <p className="mt-1 truncate text-xs text-white/45">{album.artista}{album.ano ? ` · ${album.ano}` : ""}</p>
      </Link>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <BotaoCompartilhar tipo="album" idItem={album.idAlbum} titulo={album.titulo} artista={album.artista} />
        <span className="inline-flex items-center rounded-full bg-violet-500/10 px-2.5 py-1 text-[11px] text-violet-300">
          {album.status === "QUERO_OUVIR" ? "Quero ouvir" : album.status === "OUVINDO" ? "Ouvindo" : "Já ouvi"}
        </span>
        <form action={favoritarAction}>
          <input type="hidden" name="tipo" value="album" />
          <input type="hidden" name="idItem" value={album.idAlbum} />
          <button type="submit" aria-label={album.favorito ? `Desfavoritar ${album.titulo}` : `Favoritar ${album.titulo}`} aria-pressed={album.favorito} title={album.favorito ? "Desfavoritar" : "Adicionar aos favoritos"} className={`rounded-lg p-1.5 text-2xl leading-none transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${album.favorito ? "text-amber-300" : "text-white/30 hover:text-amber-200"}`}>
            <span aria-hidden="true">★</span>
          </button>
        </form>
      </div>

      <div className="mt-3">
        <SeletorStatusBiblioteca key={`${album.idAlbum}-${album.status}`} idAlbum={album.idAlbum} statusInicial={album.status} titulo={album.titulo} />
      </div>

      <button type="button" onClick={alternar} aria-expanded={aberto} className="mt-3 flex w-full items-center justify-between rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-violet-200 transition hover:border-violet-400/30 hover:bg-violet-500/[0.07]">
        <span>{aberto ? "Ocultar músicas" : "Ver músicas do álbum"}</span>
        <span aria-hidden="true">{aberto ? "−" : "+"}</span>
      </button>

      {aberto && (
        <div className="mt-3 border-t border-white/10 pt-2">
          {carregando && <p className="py-4 text-center text-xs text-white/40">Carregando músicas...</p>}
          {erro && <p role="status" className="py-3 text-xs text-amber-300">{erro}</p>}
          {!carregando && !erro && faixas.length === 0 && <p className="py-4 text-center text-xs text-white/40">Nenhuma música cadastrada.</p>}
          <ul className="max-h-64 divide-y divide-white/[0.06] overflow-y-auto">
            {faixas.map((faixa) => (
              <li key={faixa.idMusica} className="flex items-center gap-2 py-2">
                <span className="w-4 shrink-0 text-right text-[10px] text-white/30">{faixa.faixa ?? "–"}</span>
                <span className="min-w-0 flex-1 text-xs text-white/80">{faixa.titulo}</span>
                <BotaoCompartilhar tipo="musica" idItem={faixa.idMusica} titulo={faixa.titulo} artista={album.artista} />
                {faixa.status === "JA_OUVI" && <span className="text-xs text-emerald-300" title="Já ouvi">✓</span>}
                <select
                  aria-label={`Situação de ${faixa.titulo}`}
                  value={faixa.status ?? ""}
                  disabled={salvando === faixa.idMusica}
                  onChange={(e) => alterar(faixa, e.target.value)}
                  className="max-w-[112px] rounded-md border border-white/10 bg-neutral-900 px-1.5 py-1.5 text-[10px] text-white outline-none focus:border-violet-500 disabled:opacity-50"
                >
                  <option value="">Não adicionada</option>
                  <option value="QUERO_OUVIR">Quero ouvir</option>
                  <option value="JA_OUVI">Já ouvi</option>
                </select>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[10px] leading-4 text-white/35">Ao marcar uma faixa como já ouvida, o álbum passa de Quero ouvir para Ouvindo. Quando todas estiverem concluídas, o álbum passa para Já ouvi.</p>
        </div>
      )}
    </li>
  );
}
