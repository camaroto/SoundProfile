"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { salvarPersonalizacao, type EstadoPersonalizacao } from "./actions";
import PalcoPerfil from "@/app/components/moldura/palco-perfil";
import BalaoPerfil, { EnfeiteFoto } from "@/app/components/moldura/balao";
import { BALOES, ENFEITES, MOLDURAS, type IdBalao, type IdEnfeite, type IdMoldura } from "@/lib/molduras";

const LIMITES_BYTES = { avatar: 2 * 1024 * 1024, banner: 10 * 1024 * 1024 } as const;
const MAX_ENVIO_BYTES = 3.5 * 1024 * 1024;

// Otimiza imagens estáticas no navegador para caber no limite de requisição
// das funções do Vercel. GIFs pequenos são enviados sem alteração para manter a animação.
async function otimizarImagem(arquivo: File): Promise<File> {
  if (arquivo.type === "image/gif") {
    if (arquivo.size > MAX_ENVIO_BYTES) {
      throw new Error("GIFs acima de 3,5 MB não podem ser enviados por este formulário sem perder a animação. Use um GIF menor.");
    }
    return arquivo;
  }

  const bitmap = await createImageBitmap(arquivo);
  try {
    let escala = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
    for (let tentativa = 0; tentativa < 7; tentativa++) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * escala));
      canvas.height = Math.max(1, Math.round(bitmap.height * escala));
      const contexto = canvas.getContext("2d");
      if (!contexto) throw new Error("Não foi possível preparar a imagem.");
      contexto.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const qualidade = Math.max(0.55, 0.88 - tentativa * 0.055);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", qualidade));
      if (!blob) throw new Error("Não foi possível comprimir a imagem.");
      if (blob.size <= MAX_ENVIO_BYTES) {
        const nome = arquivo.name.replace(/\.[^.]+$/, "") || "banner";
        return new File([blob], nome + ".webp", { type: "image/webp", lastModified: Date.now() });
      }
      escala *= 0.8;
    }
    throw new Error("Não foi possível reduzir a imagem o suficiente. Tente uma imagem menor.");
  } finally {
    bitmap.close();
  }
}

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
  posX = 50,
  posY = 50,
  zoom = 100,
  aoMudarEnquadramento,
}: {
  nome: "avatar" | "banner";
  rotulo: string;
  tipo: "avatar" | "banner";
  atual: string | null;
  erro?: string;
  aoMudar?: (url: string | null) => void;
  posX?: number;
  posY?: number;
  zoom?: number;
  aoMudarEnquadramento?: (valores: { x: number; y: number; zoom: number }) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previa, setPrevia] = useState<string | null>(null);
  const [remover, setRemover] = useState(false);
  const [erroLocal, setErroLocal] = useState("");
  const [ajustando, setAjustando] = useState(false);
  const [x, setX] = useState(posX);
  const [y, setY] = useState(posY);
  const [escala, setEscala] = useState(zoom);

  useEffect(() => {
    const form = inputRef.current?.form;
    const limpar = () => {
      setPrevia(null);
      setRemover(false);
      setErroLocal("");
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

  function atualizarCrop(nx: number, ny: number, nz: number) {
    setX(nx);
    setY(ny);
    setEscala(nz);
    aoMudarEnquadramento?.({ x: nx, y: ny, zoom: nz });
  }

  async function aoEscolher(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const arquivo = input.files?.[0];
    setErroLocal("");
    if (!arquivo) {
      setPrevia(null);
      aoMudar?.(remover ? null : atual);
      return;
    }
    if (arquivo.size > LIMITES_BYTES[nome]) {
      e.target.value = "";
      setPrevia(null);
      setErroLocal(`Arquivo muito grande. O limite é ${LIMITES_BYTES[nome] / 1024 / 1024} MB.`);
      aoMudar?.(remover ? null : atual);
      return;
    }
    setRemover(false);
    try {
      setErroLocal("Preparando imagem...");
      const otimizada = await otimizarImagem(arquivo);
      const transferencia = new DataTransfer();
      transferencia.items.add(otimizada);
      input.files = transferencia.files;
      const url = URL.createObjectURL(otimizada);
      setPrevia(url);
      setErroLocal("");
      aoMudar?.(url);
      if (tipo === "banner") setAjustando(true);
    } catch (erro) {
      input.value = "";
      setPrevia(null);
      setErroLocal(erro instanceof Error ? erro.message : "Não foi possível preparar a imagem.");
      aoMudar?.(remover ? null : atual);
    }
  }

  const imagem = previa ?? (remover ? null : atual);
  const idErro = `${nome}-erro`;
  const mensagem = erroLocal || erro;
  const estiloImagem = tipo === "banner"
    ? { objectPosition: `${x}% ${y}%`, transform: `scale(${escala / 100})` }
    : undefined;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-white">{rotulo}</p>
        {tipo === "banner" && imagem && (
          <button type="button" onClick={() => setAjustando((v) => !v)} className="rounded-lg border border-violet-400/30 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-200 transition hover:border-violet-300/60 hover:bg-violet-500/20">
            {ajustando ? "Fechar ajustes" : "Ajustar enquadramento"}
          </button>
        )}
      </div>

      <div className={`relative overflow-hidden border border-white/10 bg-gradient-to-br from-violet-950 via-[#171020] to-fuchsia-950 ${tipo === "banner" ? "aspect-[3/1] rounded-xl" : "h-28 w-28 rounded-full"}`}>
        {imagem && <img src={imagem} alt={`Prévia de ${rotulo.toLowerCase()}`} className="h-full w-full object-cover" style={estiloImagem} />}
        {!imagem && <div className="flex h-full items-center justify-center text-xs text-white/30">Sem imagem</div>}
      </div>

      <input ref={inputRef} type="file" name={nome} accept="image/jpeg,image/png,image/webp,image/gif" onChange={aoEscolher} aria-label={`Escolher ${rotulo.toLowerCase()}`} aria-invalid={mensagem ? true : undefined} aria-describedby={mensagem ? idErro : undefined} className="mt-3 block w-full text-sm text-white/60 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-violet-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-violet-500" />
      <p className="mt-1 text-xs text-white/35">JPG, PNG, WebP ou GIF animado. Banner: até 10 MB; foto: até 2 MB. Imagens estáticas são otimizadas automaticamente antes do envio.</p>

      {tipo === "banner" && imagem && ajustando && (
        <div className="mt-4 space-y-4 rounded-xl border border-violet-400/20 bg-violet-500/[0.06] p-4">
          <div>
            <div className="mb-2 flex justify-between text-xs text-white/65"><label htmlFor="banner-pos-x">Posição horizontal</label><span>{x}%</span></div>
            <input id="banner-pos-x" type="range" min="0" max="100" value={x} onChange={(e) => atualizarCrop(Number(e.target.value), y, escala)} className="w-full accent-violet-400" />
          </div>
          <div>
            <div className="mb-2 flex justify-between text-xs text-white/65"><label htmlFor="banner-pos-y">Posição vertical</label><span>{y}%</span></div>
            <input id="banner-pos-y" type="range" min="0" max="100" value={y} onChange={(e) => atualizarCrop(x, Number(e.target.value), escala)} className="w-full accent-violet-400" />
          </div>
          <div>
            <div className="mb-2 flex justify-between text-xs text-white/65"><label htmlFor="banner-zoom">Zoom</label><span>{escala}%</span></div>
            <input id="banner-zoom" type="range" min="100" max="200" value={escala} onChange={(e) => atualizarCrop(x, y, Number(e.target.value))} className="w-full accent-violet-400" />
          </div>
          <button type="button" onClick={() => atualizarCrop(50, 50, 100)} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-white/65 transition hover:bg-white/5 hover:text-white">Centralizar e redefinir zoom</button>
          <p className="text-xs text-white/35">Ajuste a área que ficará visível no banner. GIFs continuam animados.</p>
        </div>
      )}

      {atual && !previa && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => { setRemover((v) => !v); aoMudar?.(remover ? atual : null); }} className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition ${remover ? "border-amber-400/30 bg-amber-400/10 text-amber-200 hover:bg-amber-400/15" : "border-red-400/20 bg-red-500/[0.07] text-red-200/80 hover:border-red-300/40 hover:bg-red-500/15"}`}>
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M3.5 5.5h13M8 5.5V3.8h4v1.7m-6.5 0 .7 10.2h7.6l.7-10.2M8 8.5v4.5m4-4.5v4.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            {remover ? "Manter imagem" : `Remover ${nome === "avatar" ? "foto" : "banner"}`}
          </button>
          {remover && <span className="text-xs text-amber-200/70">Será removida ao salvar.</span>}
        </div>
      )}
      {previa && (
        <button type="button" onClick={() => { setPrevia(null); if (inputRef.current) inputRef.current.value = ""; aoMudar?.(atual); }} className="mt-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-white/60 transition hover:bg-white/5 hover:text-white">Desfazer nova imagem</button>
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
  const [bannerCrop, setBannerCrop] = useState({ x: bannerPosXAtual, y: bannerPosYAtual, zoom: bannerZoomAtual });
  const nomePrevia = nomeExibicao || username;

  return (
    <form action={formAction} className="mt-8 flex flex-col gap-7">
      {estado.erroGeral && (
        <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
          {estado.erroGeral}
        </p>
      )}

      <SeletorImagem nome="banner" rotulo="Banner" tipo="banner" atual={bannerAtual} erro={estado.erros.banner} aoMudar={setBannerPrevia} posX={bannerCrop.x} posY={bannerCrop.y} zoom={bannerCrop.zoom} aoMudarEnquadramento={setBannerCrop} />
      <SeletorImagem nome="avatar" rotulo="Foto de perfil" tipo="avatar" atual={avatarAtual} erro={estado.erros.avatar} aoMudar={setAvatarPrevia} />

      {/* Os valores enviados ao servidor. Os botões de escolha abaixo só mudam este estado. */}
      <input type="hidden" name="moldura" value={moldura ?? ""} />
      <input type="hidden" name="balao" value={balao ?? ""} />
      <input type="hidden" name="enfeite" value={enfeite ?? ""} />
      <input type="hidden" name="bannerPosX" value={bannerCrop.x} />
      <input type="hidden" name="bannerPosY" value={bannerCrop.y} />
      <input type="hidden" name="bannerZoom" value={bannerCrop.zoom} />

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
              <PalcoPerfil key={moldura} nome={nomePrevia} banner={bannerPrevia} avatar={avatarPrevia} moldura={moldura} balao={balao} enfeite={enfeite} bannerPosX={bannerCrop.x} bannerPosY={bannerCrop.y} bannerZoom={bannerCrop.zoom} />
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
            <div className="relative mx-9 mt-8 h-24 w-24">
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
