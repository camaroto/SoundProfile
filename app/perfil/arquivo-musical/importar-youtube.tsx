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
      setMensagem(`Importação concluída: ${resultado.novas ?? 0} novas reproduções adicionadas. ${resultado.ignoradas ?? 0} itens ignorados (fora do YouTube Music, inválidos ou já importados).`);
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
        No <a href="https://takeout.google.com/" target="_blank" rel="noreferrer" className="text-violet-300 hover:underline">Google Takeout</a>,
        exporte o histórico do YouTube e YouTube Music em JSON. Depois, selecione o arquivo
        watch-history.json. Importamos somente os itens identificados como YouTube Music.
      </p>
      <p className="mt-2 text-xs leading-5 text-amber-200/65">
        O Takeout informa a data e a faixa, mas não quanto tempo você realmente ouviu.
        Por isso, essas reproduções entram no histórico sem acrescentar minutos às estatísticas.
        Arquivo limitado a 5 MB.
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
