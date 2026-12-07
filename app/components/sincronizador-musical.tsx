"use client";

import { useEffect } from "react";

/**
 * Mantém a coleta musical ativa enquanto o usuário estiver com o SoundProfile aberto,
 * independentemente da página em que estiver navegando.
 */
export default function SincronizadorMusical() {
  useEffect(() => {
    let ativo = true;
    let intervalo: number | undefined;
    let observadorVisibilidade: (() => void) | undefined;

    async function sincronizarSeConectada(plataforma: "deezer" | "soundcloud") {
      try {
        const status = await fetch(`/api/${plataforma}/conectar/status`, { cache: "no-store" });
        if (!status.ok || !(await status.json()).conectado || !ativo) return;
        await fetch(`/api/${plataforma}/conectar/sincronizar`, { cache: "no-store" });
      } catch {
        // Uma falha em uma plataforma não impede a coleta das demais.
      }
    }

    async function iniciarSpotify() {
      try {
        const resposta = await fetch("/api/spotify/conectar/status", { cache: "no-store" });
        if (!resposta.ok || !(await resposta.json()).conectado || !ativo) return;

        await fetch("/api/spotify/conectar/sincronizar", { cache: "no-store" });
        if (!ativo) return;

        const observar = () => {
          if (ativo) {
            void fetch("/api/spotify/conectar/observar", { cache: "no-store" }).catch(() => {});
          }
        };

        observar();
        intervalo = window.setInterval(observar, 60_000);
        observadorVisibilidade = observar;
        document.addEventListener("visibilitychange", observar);
      } catch {
        // A ausência de conexão ou uma falha temporária não deve afetar a navegação.
      }
    }

    void sincronizarSeConectada("deezer");
    void sincronizarSeConectada("soundcloud");
    void iniciarSpotify();

    return () => {
      ativo = false;
      if (intervalo !== undefined) window.clearInterval(intervalo);
      if (observadorVisibilidade) {
        document.removeEventListener("visibilitychange", observadorVisibilidade);
      }
    };
  }, []);

  return null;
}
