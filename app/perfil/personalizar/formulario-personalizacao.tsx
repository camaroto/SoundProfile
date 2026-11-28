"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { salvarPersonalizacao, type EstadoPersonalizacao } from "./actions";
import PalcoPerfil from "@/app/components/moldura/palco-perfil";
import BalaoPerfil, { EnfeiteFoto } from "@/app/components/moldura/balao";
import { BALOES, ENFEITES, MOLDURAS, type IdBalao, type IdEnfeite, type IdMoldura } from "@/lib/molduras";

const LIMITE_BYTES = 2 * 1024 * 1024;

function Erro({ id, texto }: { id: string; texto?: string }) {
  return texto ? (
    <p id={id} role="alert" className="mt-2 text-xs text-red-400">
      {texto}
    </p>
  ) : null;
}

function SeletorImagem({
  nome,
  rotulo,
  tipo,
  atual,
  erro,
  aoMudar,
  bannerPosX = 50,
  bannerPosY = 50,
  bannerZoom = 100,
  aoMudarEnquadramento,
}: {
  nome: "avatar" | "banner";
  rotulo: string;
  tipo: "avatar" | "banner";
  atual: string | null;
  erro?: string;
  aoMudar?: (url: string | null) => void;
  bannerPosX?: number;
  bannerPosY?: number;
  bannerZoom?: number;
  aoMudarEnquadramento?: (posicao: { x?: number; y?: number; zoom?: number }) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previa, setPrevia] = useState<string | null>(null);
  const [remover, setRemover] = useState(false);
  const [erroLocal, setErroLocal] = useState("");
  const [ajustar, setAjustar] = useState(false);

  useEffect(() => {
    const form = inputRef.current?.form;
    const limpar = () => {
      setPrevia(null);
      setRemover(false);
      setErroLocal("");
      setAjustar(false);
      aoMudar?.(atual);
    };
    form?.addEventListener("reset", limpar);
    return () => form?.removeEventListener("reset", limpar);
  }, [atual, aoMudar]);

  useEffect(() => {
    return () => {
      if (previa) URL.revokeObjectURL(previa);
    };
  }, [previa]);

  function aoEscolher(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    setErroLocal("");
    if (!arquivo) {
      setPrevia(null);
      aoMudar?.(remover ? null : atual);
      return;
    }
    if (arquivo.size > LIMITE_BYTES) {
      e.target.value = "";
      setPrevia(null);
      setErroLocal("Arquivo muito grande. O limite é 2 MB.");
      aoMudar?.(remover ? null : atual);
      return;
    }
    setRemover(false);
    const url = URL.createObjectURL(arquivo);
    setPrevia(url);
    aoMudar?.(url);
    if (tipo === "banner") {
      aoMudarEnquadramento?.({ x: 50, y: 50, zoom: 100 });
      setAjustar(true);
    }
  }

  const imagem = previa ?? (remover ? null : atual);
  const idErro = `${nome}-erro`;
  const mensagem = erroLocal || erro;
  const posicao = `${bannerPosX}% ${bannerPosY}%`;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-white">{rotulo}</p>
        {tipo === "banner" && imagem && (
          <button type="button" onClick={() => setAjustar((v) => !v)} className="inline-flex items-center gap-2 rounded-lg border border-violet-400/30 bg-violet-500/10 px-3 py-2 text-xs font-semibold text-violet-200 transition hover:border-violet-300/60 hover:bg-violet-500/20">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true"><path d="M4 7h16M7 4v6m10-6v6M4 17h16m-13-3v6m10-6v6" strokeLinecap="round"/></svg>
            {ajustar ? "Fechar ajuste" : "Ajustar enquadramento"}
          </button>
        )}
      </div>

      <div className={`relative overflow-hidden border border-white/10 bg-gradient-to-br from-violet-950 via-[#171020] to-fuchsia-950 ${tipo === "banner" ? "aspect-[3/1] w-full rounded-xl" : "h-28 w-28 rounded-full"}`}>
        {imagem && <img src={imagem} alt={`Prévia de ${rotulo.toLowerCase()}`} className="h-full w-full object-cover" style={tipo === "banner" ? { objectPosition: posicao, transform: `scale(${bannerZoom / 100})` } : undefined} />}
        {!imagem && <div className="flex h-full items-center justify-center text-xs text-white/30">{tipo === "banner" ? "Sem banner" : "Sem foto"}</div>}
      </div>

      <input
        ref={inputRef}
        type="file"
        name={nome}
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={aoEscolher}
        aria-label={`Escolher ${rotulo.toLowerCase()}`}
        aria-invalid={mensagem ? true : undefined}
        aria-describedby={mensagem ? idErro : undefined}
        className="block w-full text-sm text-white/60 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-violet-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-violet-500"
      />
      <p className="text-xs text-white/35">JPG, PNG, WebP ou GIF animado, até 2 MB.</p>

      {tipo === "banner" && ajustar && imagem && (
        <div className="rounded-xl border border-violet-400/25 bg-violet-500/[0.06] p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-white">Enquadrar banner</p>
              <p className="mt-1 text-xs text-white/45">Arraste os controles até deixar a parte desejada centralizada. GIFs continuam animados.</p>
            </div>
            <button type="button" onClick={() => aoMudarEnquadramento?.({ x: 50, y: 50, zoom: 100 })} className="shrink-0 rounded-lg px-2 py-1 text-xs text-violet-200 transition hover:bg-white/10">Redefinir</button>
          </div>
          <div className="mb-5 aspect-[3/1] overflow-hidden rounded-lg border border-white/15 bg-black">
            <img src={imagem} alt="Prévia do enquadramento do banner" className="h-full w-full object-cover" style={{ objectPosition: posicao, transform: `scale(${bannerZoom / 100})` }} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs text-white/70">
              <span className="mb-2 flex justify-between"><span>Posição horizontal</span><span className="tabular-nums text-violet-200">{bannerPosX}%</span></span>
              <input type="range" min="0" max="100" value={bannerPosX} onChange={(e) => aoMudarEnquadramento?.({ x: Number(e.target.value) })} className="w-full accent-violet-500" />
            </label>
            <label className="block text-xs text-white/70">
              <span className="mb-2 flex justify-between"><span>Posição vertical</span><span className="tabular-nums text-violet-200">{bannerPosY}%</span></span>
              <input type="range" min="0" max="100" value={bannerPosY} onChange={(e) => aoMudarEnquadramento?.({ y: Number(e.target.value) })} className="w-full accent-violet-500" />
            </label>
            <label className="block text-xs text-white/70 sm:col-span-2">
              <span className="mb-2 flex justify-between"><span>Zoom</span><span className="tabular-nums text-violet-200">{bannerZoom}%</span></span>
              <input type="range" min="100" max="200" step="5" value={bannerZoom} onChange={(e) => aoMudarEnquadramento?.({ zoom: Number(e.target.value) })} className="w-full accent-violet-500" />
            </label>
          </div>
        </div>
      )}

      {atual && !previa && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => { const proximo = !remover; setRemover(proximo); aoMudar?.(proximo ? null : atual); }} className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition ${remover ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20" : "border-red-400/25 bg-red-500/[0.07] text-red-300 hover:border-red-400/50 hover:bg-red-500/15"}`}>
            {remover ? (
              <><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.6L4 8m0-4v4h4" strokeLinecap="round" strokeLinejoin="round"/></svg>Manter {tipo === "banner" ? "banner" : "foto"}</>
            ) : (
              <><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M5 7l1 13h12l1-13M9 7V4h6v3" strokeLinecap="round" strokeLinejoin="round"/></svg>Remover {tipo === "banner" ? "banner" : "foto"}</>
            )}
          </button>
          {remover && <span className="text-xs text-red-300/80">Será removido ao salvar.</span>}
        </div>
      )}

      <Erro id={idErro} texto={mensagem} />
    </div>
  );
}

function Opcao({
  grupo, rotulo, descricao, marcado, aoEscolher, children,
}: {
  grupo: string;
  rotulo: string;
  descricao?: string;
  marcado: boolean;
  aoEscolher: () => void;
  children?: React.ReactNode;
}) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition focus-within:ring-2 focus-within:ring-violet-400 ${
        marcado ? "border-violet-400 bg-violet-500/15" : "border-white/10 hover:bg-white/5"
      }`}
    >
      <input type="radio" name={grupo} checked={marcado} onChange={aoEscolher} className="sr-only" />
      {children}
      <span className="min-w-0">
        <span className="block text-sm font-medium text-white">{rotulo}</span>
        {descricao && <span className="block text-xs leading-4 text-white/45">{descricao}</span>}
      </span>
    </label>
  );
}

export default function FormularioPersonalizacao({
  username,
  nomeExibicao,
  avatarAtual,
  bannerAtual,
  molduraAtual,
  balaoAtual,
  enfeiteAtual = null,
  bannerPosXAtual = 50,
  bannerPosYAtual = 50,
  bannerZoomAtual = 100,
}: {
  username: string;
  nomeExibicao: string;
  avatarAtual: string | null;
  bannerAtual: string | null;
  molduraAtual: IdMoldura | null;
  balaoAtual: IdBalao | null;
  enfeiteAtual?: IdEnfeite | null;
  bannerPosXAtual?: number;
  bannerPosYAtual?: number;
  bannerZoomAtual?: number;
}) {
  const [estado, formAction, pendente] = useActionState(salvarPersonalizacao, { erros: {} } as EstadoPersonalizacao);
  const [moldura, setMoldura] = useState<IdMoldura | null>(molduraAtual);
  const [balao, setBalao] = useState<IdBalao | null>(balaoAtual);
  const [enfeite, setEnfeite] = useState<IdEnfeite | null>(enfeiteAtual);
  const [bannerPrevia, setBannerPrevia] = useState<string | null>(bannerAtual);
  const [avatarPrevia, setAvatarPrevia] = useState<string | null>(avatarAtual);
  const [bannerPosX, setBannerPosX] = useState(bannerPosXAtual);
  const [bannerPosY, setBannerPosY] = useState(bannerPosYAtual);
  const [bannerZoom, setBannerZoom] = useState(bannerZoomAtual);
  const nomePrevia = nomeExibicao || username;

  return (
    <form action={formAction} className="mt-8 flex flex-col gap-7">
      {estado.erroGeral && (
        <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
          {estado.erroGeral}
        </p>
      )}

      <SeletorImagem nome="banner" rotulo="Banner" tipo="banner" atual={bannerAtual} erro={estado.erros.banner} aoMudar={setBannerPrevia} bannerPosX={bannerPosX} bannerPosY={bannerPosY} bannerZoom={bannerZoom} aoMudarEnquadramento={(p) => { if (p.x !== undefined) setBannerPosX(p.x); if (p.y !== undefined) setBannerPosY(p.y); if (p.zoom !== undefined) setBannerZoom(p.zoom); }} />
      <SeletorImagem nome="avatar" rotulo="Foto de perfil" tipo="avatar" atual={avatarAtual} erro={estado.erros.avatar} aoMudar={setAvatarPrevia} />

      {/* Os valores enviados ao servidor. Os botões de escolha abaixo só mudam este estado. */}
      <input type="hidden" name="moldura" value={moldura ?? ""} />
      <input type="hidden" name="balao" value={balao ?? ""} />
      <input type="hidden" name="enfeite" value={enfeite ?? ""} />
      <input type="hidden" name="bannerPosX" value={bannerPosX} />
      <input type="hidden" name="bannerPosY" value={bannerPosY} />
      <input type="hidden" name="bannerZoom" value={bannerZoom} />

      <fieldset className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
        <legend className="px-2 text-sm font-medium text-white">Moldura do perfil</legend>
        <p className="text-xs leading-5 text-white/45">
          Uma moldura envolve o banner e a sua foto. Algumas opções são animadas e aparecem em telas a partir de 768 px.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Opcao grupo="molduraUi" rotulo="Nenhuma" descricao="Perfil sem moldura." marcado={moldura === null} aoEscolher={() => setMoldura(null)}>
            <span aria-hidden="true" className="h-10 w-10 shrink-0 rounded-lg border border-dashed border-white/20" />
          </Opcao>
          {MOLDURAS.map((m) => (
            <Opcao key={m.id} grupo="molduraUi" rotulo={m.nome} descricao={m.descricao} marcado={moldura === m.id} aoEscolher={() => setMoldura(m.id)}>
              <span aria-hidden="true" className={`h-10 w-10 shrink-0 rounded-lg bg-gradient-to-br ${m.cores}`} />
            </Opcao>
          ))}
        </div>

        <div className="mt-5 hidden md:block">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-white/40">Prévia</p>
          {moldura ? (
            <div className="overflow-hidden rounded-xl border border-white/10 bg-[#08070d]">
              <PalcoPerfil key={moldura} nome={nomePrevia} banner={bannerPrevia} avatar={avatarPrevia} moldura={moldura} balao={balao} enfeite={enfeite} bannerPosX={bannerPosX} bannerPosY={bannerPosY} bannerZoom={bannerZoom} />
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-white/10 p-4 text-sm text-white/40">Escolha uma moldura para ver a prévia com o seu banner e a sua foto.</p>
          )}
        </div>
      </fieldset>

      <fieldset className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
        <legend className="px-2 text-sm font-medium text-white">Balão de fala</legend>
        <p className="text-xs leading-5 text-white/45">Um balão em pixel art que fica no canto da sua foto de perfil.</p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Opcao grupo="balaoUi" rotulo="Nenhum" marcado={balao === null} aoEscolher={() => setBalao(null)} />
          {BALOES.map((b) => (
            <Opcao key={b.id} grupo="balaoUi" rotulo={b.nome} descricao={b.animado ? "Animado" : undefined} marcado={balao === b.id} aoEscolher={() => setBalao(b.id)} />
          ))}
        </div>

        {balao && (
          <div className="mt-5">
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-white/40">Prévia</p>
            <div className="flex">
              <div className="relative mt-[72px] h-24 w-24 shrink-0 overflow-visible">
                <div className="h-full w-full overflow-hidden rounded-full border border-white/20 bg-[#171020] p-1">
                  {avatarPrevia ? (
                    <img src={avatarPrevia} alt="Prévia da foto de perfil" className="h-full w-full rounded-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-violet-950 via-[#171020] to-fuchsia-950 text-3xl font-semibold text-violet-300">
                      {nomePrevia[0]?.toUpperCase()}
                    </div>
                  )}
                </div>
                <BalaoPerfil tipo={balao} className="absolute left-[78%] top-[6%] -translate-y-full" />
              </div>
            </div>
          </div>
        )}
      </fieldset>

      <fieldset className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
        <legend className="px-2 text-sm font-medium text-white">Enfeite da foto</legend>
        <p className="text-xs leading-5 text-white/45">Um detalhe animado que fica sobre a sua foto de perfil.</p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Opcao grupo="enfeiteUi" rotulo="Nenhum" marcado={enfeite === null} aoEscolher={() => setEnfeite(null)} />
          {ENFEITES.map((e) => (
            <Opcao key={e.id} grupo="enfeiteUi" rotulo={e.nome} descricao={e.descricao} marcado={enfeite === e.id} aoEscolher={() => setEnfeite(e.id)} />
          ))}
        </div>

        {enfeite && (
          <div className="mt-5">
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-white/40">Prévia</p>
            <div className="relative h-24 w-24">
              <div className="h-full w-full overflow-hidden rounded-full border border-white/20 bg-[#171020]">
                {avatarPrevia && <img src={avatarPrevia} alt="Prévia da foto com enfeite" className="h-full w-full object-cover" />}
              </div>
              <EnfeiteFoto tipo={enfeite} />
            </div>
          </div>
        )}
      </fieldset>

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={pendente}
          className="rounded-lg bg-purple-600 px-6 py-3 font-bold text-white transition hover:bg-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pendente ? "Salvando..." : "Salvar personalização"}
        </button>
        <Link
          href={`/perfil/${username}`}
          className="rounded-lg border border-white/10 px-6 py-3 font-medium text-white/70 transition hover:bg-white/5 hover:text-white"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
