"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

type Props = { usuario: { username: string } | null };

const traco = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const Icone = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" {...traco}>{children}</svg>
);
const ICONES = {
  inicio: <Icone><path d="m3.5 11 8.5-7 8.5 7M5.5 9.7V20h13V9.7M10 20v-6h4v6" /></Icone>,
  buscar: <Icone><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></Icone>,
  musica: <Icone><path d="M9 18V6l11-2v12" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="17.5" cy="16" r="2.5" /></Icone>,
  biblioteca: <Icone><path d="M5 4.5h4V20H5zM11 4.5h4V20h-4zM17.2 5.2l3.6 1-3.6 13.8-3.6-1" /></Icone>,
  social: <Icone><path d="M20 12a7.5 7.5 0 0 1-11 6.6L4 20l1.4-4.6A7.5 7.5 0 1 1 20 12z" /></Icone>,
  perfil: <Icone><circle cx="12" cy="8" r="4" /><path d="M4.5 20c.8-3.6 3.7-5.5 7.5-5.5s6.7 1.9 7.5 5.5" /></Icone>,
  entrar: <Icone><path d="M14 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5M10 8l-4 4 4 4M6 12h10" /></Icone>,
} as const;

// A conversa ocupa a tela toda e tem o campo de mensagem embaixo: a barra sai da frente.
const CONVERSA = /^\/social\/mensagens\/\d+(\/|$)/;

function assinarTeclado(aviso: () => void) {
  const vv = window.visualViewport;
  vv?.addEventListener("resize", aviso);
  return () => vv?.removeEventListener("resize", aviso);
}
/** Teclado virtual aberto: a área visível fica bem menor que a janela. */
function tecladoAberto() {
  const vv = window.visualViewport;
  return !!vv && window.innerHeight - vv.height > 150;
}

/**
 * Barra de navegação inferior, no estilo de aplicativo. Só aparece abaixo de 1024 px: no computador
 * continua valendo o cabeçalho de sempre.
 */
export default function NavegacaoMobile({ usuario }: Props) {
  const caminho = usePathname();
  const teclado = useSyncExternalStore(assinarTeclado, tecladoAberto, () => false);

  if (CONVERSA.test(caminho)) return null;

  const itens = usuario
    ? [
        { rotulo: "Início", href: "/", icone: ICONES.inicio, ativo: caminho === "/" },
        { rotulo: "Buscar", href: "/buscar", icone: ICONES.buscar, ativo: caminho.startsWith("/buscar") },
        { rotulo: "Biblioteca", href: "/biblioteca", icone: ICONES.biblioteca, ativo: caminho.startsWith("/biblioteca") },
        { rotulo: "Social", href: "/social", icone: ICONES.social, ativo: caminho.startsWith("/social") },
        { rotulo: "Perfil", href: `/perfil/${usuario.username}`, icone: ICONES.perfil, ativo: caminho.startsWith("/perfil") },
      ]
    : [
        { rotulo: "Início", href: "/", icone: ICONES.inicio, ativo: caminho === "/" },
        { rotulo: "Buscar", href: "/buscar", icone: ICONES.buscar, ativo: caminho.startsWith("/buscar") },
        { rotulo: "Músicas", href: "/musica", icone: ICONES.musica, ativo: caminho.startsWith("/musica") },
        { rotulo: "Entrar", href: "/login", icone: ICONES.entrar, ativo: caminho.startsWith("/login") || caminho.startsWith("/cadastro") },
      ];

  return (
    <>
      {/* Espaço no fim da página para o rodapé não ficar escondido atrás da barra */}
      {!teclado && <div aria-hidden="true" className="h-[calc(3.75rem+env(safe-area-inset-bottom))] bg-[#0b0c0f] lg:hidden" />}
      <nav
        aria-label="Navegação do aplicativo"
        className={`fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-[#0b0a12]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden ${teclado ? "hidden" : ""}`}
      >
        <ul className="mx-auto grid max-w-xl" style={{ gridTemplateColumns: `repeat(${itens.length}, minmax(0, 1fr))` }}>
          {itens.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={item.ativo ? "page" : undefined}
                className={`relative flex h-[3.75rem] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-400 ${item.ativo ? "text-violet-300" : "text-white/55 hover:text-white"}`}
              >
                {item.ativo && <span aria-hidden="true" className="absolute top-0 h-0.5 w-8 rounded-full bg-violet-400" />}
                {item.icone}
                <span>{item.rotulo}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
