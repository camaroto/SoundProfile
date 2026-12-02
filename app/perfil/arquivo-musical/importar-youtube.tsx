"use client";

import { useState } from "react";

export default function ImportarHistoricoYoutube() {
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [mensagem, setMensagem] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function importar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!arquivo) return;
    setCarregando(true);
    setMensagem("");
    try {
      const dados = new FormData();
      dados.append("arquivo", arquivo);
      const resposta = await fetch("/api/estatisticas-musicais/importar-youtube", { method: "POST", body: dados });
      const resultado = await resposta.json();
      if (!resposta.ok) throw new Error(resultado.mensagem || "Não foi possível importar o arquivo.");
      setMensagem(`Importação concluída: ${resultado.novas} novas reproduções adicionadas.`);
      setArquivo(null);
    } catch (erro) {
      setMensagem(erro instanceof Error ? erro.message : "Falha na importação.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
      <h2 className="font-semibold">Importar YouTube Music</h2>
      <p className="mt-2 text-sm leading-6 text-white/45">
        Exporte seu histórico pelo Google Takeout e selecione o arquivo watch-history.json.
        O arquivo é usado apenas para registrar as reproduções identificadas como YouTube Music.
      </p>
      <form onSubmit={importar} className="mt-4 flex flex-col gap-3 sm:flex-row">
        <input
          type="file"
          accept=".json,application/json"
          onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
          className="min-w-0 flex-1 text-sm text-white/60 file:mr-3 file:rounded-lg file:border-0 file:bg-violet-500/15 file:px-3 file:py-2 file:text-violet-200"
        />
        <button disabled={!arquivo || carregando} className="rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">
          {carregando ? "Importando..." : "Importar histórico"}
        </button>
      </form>
      {mensagem && <p role="status" className="mt-3 text-sm text-white/65">{mensagem}</p>}
    </section>
  );
}
