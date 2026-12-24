"use client";

import { useEffect } from "react";

/**
 * Fecha qualquer <details data-fechar-fora> aberto ao tocar fora dele ou apertar Esc.
 * Os menus de compartilhar são <details>, que por padrão só fecham no próprio botão.
 */
export default function FecharAoClicarFora() {
  useEffect(() => {
    function fecharOutros(alvo: EventTarget | null) {
      document.querySelectorAll<HTMLDetailsElement>("details[data-fechar-fora][open]").forEach((d) => {
        if (!alvo || !(alvo instanceof Node) || !d.contains(alvo)) d.open = false;
      });
    }
    const aoClicar = (e: MouseEvent) => fecharOutros(e.target);
    const aoTeclar = (e: KeyboardEvent) => e.key === "Escape" && fecharOutros(null);
    document.addEventListener("click", aoClicar);
    document.addEventListener("keydown", aoTeclar);
    return () => {
      document.removeEventListener("click", aoClicar);
      document.removeEventListener("keydown", aoTeclar);
    };
  }, []);
  return null;
}
