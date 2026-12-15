import Avatar from "@/app/components/social/avatar";
import type { Pessoa } from "@/lib/seguidores";
import { compartilharItemAction } from "@/app/social/compartilhar-actions";
import { classeBotaoIcone, IconeCompartilhar } from "@/app/components/botoes-acao";

export type TipoCompartilhavel = "album" | "artista" | "musica";

type Props = {
  tipo: TipoCompartilhavel;
  slug: string;
  titulo: string;
  subtitulo?: string;
  seguidores: Pessoa[];
};

const rotulos: Record<TipoCompartilhavel, string> = {
  album: "álbum",
  artista: "artista",
  musica: "música",
};

export default function CompartilharItem({ tipo, slug, titulo, subtitulo, seguidores }: Props) {
  const rotulo = rotulos[tipo];
  return (
    <details className="relative">
      <summary
        aria-label={`Compartilhar ${rotulo} ${titulo} com seguidores`}
        title={`Compartilhar ${rotulo}`}
        className={`list-none ${classeBotaoIcone("md")} [&::-webkit-details-marker]:hidden`}
      >
        <IconeCompartilhar />
      </summary>
      <div className="absolute left-0 top-full z-40 mt-3 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-white/10 bg-[#15121e] p-3 shadow-2xl shadow-black/60 sm:left-auto sm:right-0">
        <div className="border-b border-white/10 px-2 pb-3">
          <p className="font-semibold">Compartilhar {rotulo}</p>
          <p className="mt-1 truncate text-xs text-violet-200/80">{titulo}{subtitulo ? ` — ${subtitulo}` : ""}</p>
          <p className="mt-1 text-xs text-white/45">Escolha um seguidor para enviar pela conversa.</p>
        </div>
        {seguidores.length === 0 ? (
          <p className="px-2 py-5 text-center text-sm text-white/45">Você ainda não tem seguidores para compartilhar.</p>
        ) : (
          <ul className="mt-2 max-h-72 space-y-1 overflow-y-auto">
            {seguidores.map((pessoa) => (
              <li key={pessoa.idUsuario} className="flex items-center gap-2 rounded-xl px-2 py-2 transition hover:bg-white/[0.05]">
                <Avatar src={pessoa.avatar} nome={pessoa.nomeExibicao || pessoa.username} className="h-9 w-9" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{pessoa.nomeExibicao || pessoa.username}</span>
                  <span className="block truncate text-xs text-white/40">@{pessoa.username}</span>
                </span>
                <form action={compartilharItemAction}>
                  <input type="hidden" name="tipo" value={tipo} />
                  <input type="hidden" name="slug" value={slug} />
                  <input type="hidden" name="idDestinatario" value={pessoa.idUsuario} />
                  <button type="submit" className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold transition hover:bg-violet-500">
                    Enviar
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
