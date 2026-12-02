"use client";

import { useEffect } from "react";

/** Enquanto o dono mantém o perfil aberto, importa o histórico e observa o player conectado. */
export default function SincronizadorMusical() {
  useEffect(() => {
    let ativo = true;
    let intervalo: number | undefined;

    async function iniciar() {
      try {
        const resposta = await fetch("/api/spotify/conectar/status", { cache: "no-store" });
        if (!resposta.ok || !(await resposta.json()).conectado || !ativo) return;

        await fetch("/api/spotify/conectar/sincronizar", { cache: "no-store" });
        if (!ativo) return;

        const observar = () => {
          if (ativo) void fetch("/api/spotify/conectar/observar", { cache: "no-store" }).catch(() => {});
        };
        observar();
        intervalo = window.setInterval(observar, 60_000);
      } catch {
        // A ausência de conexão ou uma falha temporária não deve afetar o perfil.
      }
    }

    void iniciar();
    return () => {
      ativo = false;
      if (intervalo !== undefined) window.clearInterval(intervalo);
    };
  }, []);
  return null;
}
