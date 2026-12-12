import { Medalha, medalhaDaPosicao, TEMA_PODIO } from "@/app/components/medalha";

type Posicao = { quantidade: number; posicao: number };
export type PosicoesComunidade = {
  totalUsuarios: number;
  avaliacoes: Posicao;
  albuns: Posicao;
  favoritos: Posicao;
};

const traco = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function IconeAvaliador() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" {...traco}>
      <path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z" />
    </svg>
  );
}
function IconeColecionador() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" {...traco}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="2.4" />
      <path d="M12 3.5v3M20.5 12h-3" />
    </svg>
  );
}
function IconeCurador() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" {...traco}>
      <path d="M12 20s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" />
    </svg>
  );
}

const CATEGORIAS = [
  { id: "avaliacoes", titulo: "Avaliador", unidade: "avaliações", Icone: IconeAvaliador },
  { id: "albuns", titulo: "Colecionador", unidade: "álbuns na biblioteca", Icone: IconeColecionador },
  { id: "favoritos", titulo: "Curador", unidade: "favoritos", Icone: IconeCurador },
] as const;

const TEMA_NORMAL = {
  cartao: "border-violet-400/20 bg-gradient-to-br from-violet-500/[.12] to-fuchsia-500/[.035]",
  brilho: "bg-violet-500/25",
  numero: "from-white to-violet-300",
  barra: "from-violet-400 to-fuchsia-400",
};

/** Cartões "Sua posição na comunidade": top 3 ganham medalha e o tom do metal; os demais ficam em violeta. */
export default function PainelPosicoes({ posicoes }: { posicoes: PosicoesComunidade }) {
  const itens = CATEGORIAS.map((c) => ({ ...c, dado: posicoes[c.id] })).filter((c) => c.dado.quantidade > 0);

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {itens.map(({ id, titulo, unidade, Icone, dado }) => {
        const podio = medalhaDaPosicao(dado.posicao);
        const tema = podio ? TEMA_PODIO[podio] : TEMA_NORMAL;
        const aFrente = Math.max(0, posicoes.totalUsuarios - dado.posicao);
        const preenchimento =
          posicoes.totalUsuarios > 1 ? Math.max(6, ((posicoes.totalUsuarios - dado.posicao) / (posicoes.totalUsuarios - 1)) * 100) : 100;

        return (
          <article key={id} className={`relative overflow-hidden rounded-2xl border p-4 ${tema.cartao}`}>
            <div aria-hidden="true" className={`pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full blur-3xl ${tema.brilho}`} />

            <div className="relative flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-white/[.08] text-white/80">
                    <Icone />
                  </span>
                  <p className="text-[11px] font-semibold uppercase tracking-[.16em] text-white/60">{titulo}</p>
                </div>
                <p className="mt-4 flex items-end gap-1.5 leading-none">
                  <span className="pb-1.5 text-[11px] font-semibold uppercase tracking-[.2em] text-white/40">Top</span>
                  <span className={`bg-gradient-to-b bg-clip-text text-5xl font-black tracking-tight tabular-nums text-transparent ${tema.numero}`}>
                    #{dado.posicao}
                  </span>
                </p>
                <p className="mt-2 text-sm text-white/60">
                  <strong className="font-semibold text-white/85">{dado.quantidade.toLocaleString("pt-BR")}</strong> {unidade}
                </p>
              </div>
              {podio && <Medalha posicao={podio} tamanho={58} className="shrink-0" />}
            </div>

            <div className="relative mt-4">
              <div className="h-1.5 overflow-hidden rounded-full bg-white/[.08]" role="img" aria-label={`Posição ${dado.posicao} de ${posicoes.totalUsuarios}`}>
                <div className={`h-full rounded-full bg-gradient-to-r ${tema.barra}`} style={{ width: `${preenchimento}%` }} />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-white/40">
                <span>{aFrente > 0 ? `À frente de ${aFrente} membro${aFrente === 1 ? "" : "s"}` : "Entre os primeiros membros"}</span>
                <span className="tabular-nums">#{dado.posicao} de {posicoes.totalUsuarios}</span>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
