"use client";

import { useEffect, useState } from "react";
import { fecharFolhaIos, instalarApp, useInstalacao } from "./instalacao";

const CHAVE = "sp:instalar-dispensado";
const QUINZE_DIAS = 15 * 24 * 60 * 60 * 1000;

function IconeCompartilharIos() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="inline align-text-bottom">
      <path d="M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a1 1 0 0 0-1-1h-1" />
    </svg>
  );
}

/**
 * Convite discreto para instalar o app (só em telas pequenas, depois de um tempo de uso). Fica escondido
 * se a pessoa já instalou, está dentro do app ou dispensou nos últimos 15 dias.
 */
export default function ConviteInstalarApp() {
  const { instalado, podeInstalar, instrucoesIos, folhaIosAberta } = useInstalacao();
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const dispensadoEm = Number(localStorage.getItem(CHAVE) ?? 0);
        if (Date.now() - dispensadoEm > QUINZE_DIAS) setPronto(true);
      } catch {
        setPronto(true);
      }
    }, 20_000);
    return () => window.clearTimeout(t);
  }, []);

  function dispensar() {
    try {
      localStorage.setItem(CHAVE, String(Date.now()));
    } catch {
      /* sem armazenamento: só some nesta sessão */
    }
    setPronto(false);
  }

  const oferecer = !instalado && (podeInstalar || instrucoesIos);

  return (
    <>
      {oferecer && pronto && (
        <div role="region" aria-label="Instalar o aplicativo" className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+4.75rem)] z-40 rounded-2xl border border-violet-400/25 bg-[#14101f]/95 p-4 shadow-2xl shadow-black/60 backdrop-blur-xl lg:hidden">
          <p className="font-semibold">Instale o SoundProfile</p>
          <p className="mt-1 text-sm leading-5 text-white/60">Abra direto da tela inicial, em tela cheia, como um aplicativo.</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => void instalarApp()} className="h-11 flex-1 rounded-full bg-violet-600 text-sm font-semibold transition hover:bg-violet-500 active:scale-[.98]">
              {podeInstalar ? "Instalar" : "Como instalar"}
            </button>
            <button type="button" onClick={dispensar} className="h-11 rounded-full px-4 text-sm text-white/55 transition hover:bg-white/10 hover:text-white">
              Agora não
            </button>
          </div>
        </div>
      )}

      {folhaIosAberta && (
        <div className="fixed inset-0 z-[70] flex items-end bg-black/60 lg:hidden" onClick={fecharFolhaIos}>
          <div role="dialog" aria-modal="true" aria-label="Instalar no iPhone" onClick={(e) => e.stopPropagation()} className="w-full rounded-t-3xl border-t border-white/10 bg-[#14101f] px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-5">
            <p className="text-lg font-semibold">Instalar no iPhone</p>
            <ol className="mt-4 space-y-3 text-sm leading-6 text-white/75">
              <li>1. Toque em <strong className="text-white">Compartilhar</strong> <IconeCompartilharIos /> na barra do Safari.</li>
              <li>2. Role e toque em <strong className="text-white">Adicionar à Tela de Início</strong>.</li>
              <li>3. Confirme em <strong className="text-white">Adicionar</strong>. O ícone do SoundProfile aparece na sua tela.</li>
            </ol>
            <button type="button" onClick={fecharFolhaIos} className="mt-5 h-12 w-full rounded-full bg-violet-600 text-sm font-semibold transition hover:bg-violet-500">Entendi</button>
          </div>
        </div>
      )}
    </>
  );
}
