"use client";

import { useSyncExternalStore } from "react";

/**
 * Estado de instalação do app. No Android/Chrome o navegador avisa (beforeinstallprompt) e dá para abrir
 * o diálogo de instalação; no iPhone/iPad não existe esse evento, então mostramos as instruções do Safari.
 */
type EventoInstalacao = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

export type EstadoInstalacao = {
  /** Já está aberto como app (tela inicial ou aplicativo nativo). */
  instalado: boolean;
  /** O navegador oferece o diálogo de instalação. */
  podeInstalar: boolean;
  /** iPhone/iPad no Safari: instalar é manual. */
  instrucoesIos: boolean;
  /** Folha com as instruções do iPhone aberta. */
  folhaIosAberta: boolean;
};

const ESTADO_SERVIDOR: EstadoInstalacao = { instalado: false, podeInstalar: false, instrucoesIos: false, folhaIosAberta: false };

let evento: EventoInstalacao | null = null;
let folhaIosAberta = false;
let atual: EstadoInstalacao = ESTADO_SERVIDOR;
const ouvintes = new Set<() => void>();

function calcular(): EstadoInstalacao {
  if (typeof window === "undefined") return ESTADO_SERVIDOR;
  const ua = navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const safari = /safari/i.test(ua) && !/crios|fxios|edgios|chrome|android/i.test(ua);
  const instalado =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    typeof (window as Window & { Capacitor?: unknown }).Capacitor !== "undefined";
  return { instalado, podeInstalar: evento !== null, instrucoesIos: ios && safari && !instalado, folhaIosAberta };
}

function atualizar() {
  atual = calcular();
  ouvintes.forEach((o) => o());
}

if (typeof window !== "undefined") {
  atual = calcular();
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    evento = e as EventoInstalacao;
    atualizar();
  });
  window.addEventListener("appinstalled", () => {
    evento = null;
    atualizar();
  });
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  return () => ouvintes.delete(ouvinte);
}

export async function instalarApp() {
  if (evento) {
    const e = evento;
    await e.prompt();
    await e.userChoice.catch(() => null);
    evento = null;
    atualizar();
  } else if (atual.instrucoesIos) {
    folhaIosAberta = true;
    atualizar();
  }
}

export function fecharFolhaIos() {
  folhaIosAberta = false;
  atualizar();
}

export function useInstalacao(): EstadoInstalacao {
  return useSyncExternalStore(assinar, () => atual, () => ESTADO_SERVIDOR);
}
