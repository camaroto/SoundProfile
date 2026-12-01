import Link from "next/link";
import { DiscoRating } from "@/app/components/disco-rating";
import { Capa, card, formatarData, TituloSecao } from "@/app/components/ui";
import { resumoAvaliacaoPerfil } from "@/lib/avaliacoes-perfil";
import PainelAvaliacaoPerfil from "./painel";

export default async function SecaoAvaliacaoPerfil({
  idUsuario,
  idUsuarioAtual,
  username,
  nome,
  ehDono,
}: {
  idUsuario: number;
  idUsuarioAtual: number | null;
  username: string;
  nome: string;
  ehDono: boolean;
}) {
  const resumo = await resumoAvaliacaoPerfil(idUsuario, idUsuarioAtual);
  const podeAvaliar = idUsuarioAtual !== null && !ehDono;

  return (
    <section id="avaliacoes-perfil" className="mt-10 scroll-mt-24 space-y-5">
      <TituloSecao titulo="Avaliações do perfil" descricao="O que a comunidade pensa sobre este membro." />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.8fr)]">
        <div className={`${card} space-y-5 p-5`}>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm text-white/45">Nota média da comunidade</p>
              <p className="mt-1 text-3xl font-semibold tabular-nums text-amber-200">
                {resumo.media !== null ? resumo.media.toFixed(1).replace(".", ",") : "—"}
                <span className="ml-1 text-sm font-normal text-white/35">/ 5</span>
              </p>
            </div>
            <p className="text-sm text-white/45">{resumo.total} avaliação{resumo.total === 1 ? "" : "ões"}</p>
          </div>
          {resumo.media !== null && <DiscoRating nota={resumo.media} tamanho={20} />}
          {resumo.avaliacoes.length === 0 && <p className="text-sm text-white/40">Este perfil ainda não recebeu avaliações.</p>}
          {resumo.avaliacoes.length > 0 && (
            <ul className="space-y-3">
              {resumo.avaliacoes.map((a) => (
                <li key={a.idAvaliacaoPerfil} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                  <div className="flex items-center gap-3">
                    <Link href={`/perfil/${a.username}`} className="shrink-0">
                      <Capa src={a.avatar} nome={a.nomeExibicao || a.username} alt="" className="h-10 w-10 rounded-full" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link href={`/perfil/${a.username}`} className="block truncate text-sm font-medium hover:text-violet-300">{a.nomeExibicao || a.username}</Link>
                      <p className="text-xs text-white/35">@{a.username} · {formatarData(a.data)}</p>
                    </div>
                    <DiscoRating nota={a.nota} tamanho={14} />
                  </div>
                  {a.comentario && <p className="mt-3 whitespace-pre-line text-sm leading-6 text-white/65">{a.comentario}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
        {podeAvaliar ? (
          <div className={`${card} h-fit p-5`}>
            <h3 className="mb-4 font-semibold">{resumo.minha ? "Sua avaliação" : "Avalie este membro"}</h3>
            <PainelAvaliacaoPerfil idAvaliado={idUsuario} logado minha={resumo.minha} nome={nome} />
          </div>
        ) : ehDono ? (
          <div className={`${card} h-fit p-5`}>
            <p className="text-sm leading-6 text-white/45">Outros membros podem avaliar seu perfil. Você não pode avaliar a si mesmo.</p>
          </div>
        ) : (
          <div className={`${card} h-fit p-5`}>
            <h3 className="mb-2 font-semibold">Avalie este membro</h3>
            <PainelAvaliacaoPerfil idAvaliado={idUsuario} logado={false} minha={null} nome={nome} />
          </div>
        )}
      </div>
    </section>
  );
}
