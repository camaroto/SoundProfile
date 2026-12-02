"use client";

import { useEffect } from "react";

/** Enquanto o dono mantém o perfil aberto, observa o player a cada minuto. */
export default function SincronizadorMusical() {
  useEffect(() => {
    let ativo = true;
    const observar = () => {
      if (ativo) void fetch("/api/spotify/conectar/observar", { cache: "no-store" }).catch(() => {});
    };
    observar();
    const intervalo = window.setInterval(observar, 60_000);
    return () => {
      ativo = false;
      window.clearInterval(intervalo);
    };
  }, []);
  return null;
}
