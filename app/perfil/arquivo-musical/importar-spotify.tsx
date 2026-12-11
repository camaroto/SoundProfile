"use client";

import { useRef, useState } from "react";
import { unzip, strFromU8 } from "fflate";
import {
  dividirEmLotes,
  ehArquivoDeHistorico,
  extrairReproducoes,
  MINIMO_MS,
  type ReproducaoImportada,
} from "@/lib/spotify-historico";

const TAMANHO_LOTE = 2000;

type Resultado = { novas: number; completadas: number; ignoradas: number; analisadas: number };

/** Lê um .zip do Spotify e devolve só os JSON de histórico de áudio (sem descompactar o resto). */
function lerZip(dados: Uint8Array): Promise<{ nome: string; texto: string }[]> {
  return new Promise((resolve, reject) => {
    unzip(dados, { filter: (arquivo) => ehArquivoDeHistorico(arquivo.name) }, (erro, arquivos) => {
      if (erro) return reject(erro);
      resolve(Object.entries(arquivos).map(([nome, conteudo]) => ({ nome, texto: strFromU8(conteudo) })));
    });
  });
}

export default function ImportarHistoricoSpotify() {
  const entrada = useRef<HTMLInputElement>(null);
  const [arquivos, setArquivos] = useState<File[]>([]);
  const [progresso, setProgresso] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState(false);
  const [carregando, setCarregando] = useState(false);

  async function importar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (arquivos.length === 0) return;
    setCarregando(true);
    setErro(false);
    setMensagem("");

    try {
      setProgresso("Lendo os arquivos...");
      const textos: { nome: string; texto: string }[] = [];
      for (const arquivo of arquivos) {
        if (/\.zip$/i.test(arquivo.name)) {
          textos.push(...(await lerZip(new Uint8Array(await arquivo.arrayBuffer()))));
        } else {
          textos.push({ nome: arquivo.name, texto: await arquivo.text() });
        }
      }
      if (textos.length === 0) {
        throw new Error("Não encontrei arquivos de histórico de áudio do Spotify nesse envio.");
      }

      const reproducoes: ReproducaoImportada[] = [];
      let descartadas = 0;
      for (const { nome, texto } of textos) {
        let json: unknown;
        try {
          json = JSON.parse(texto);
        } catch {
          throw new Error(`O arquivo ${nome} não é um JSON válido.`);
        }
        const { validas, ignoradas } = extrairReproducoes(json);
        reproducoes.push(...validas);
        descartadas += ignoradas;
      }
      if (reproducoes.length === 0) {
        throw new Error("Nenhuma reprodução de música encontrada nesses arquivos.");
      }

      const lotes = dividirEmLotes(reproducoes, TAMANHO_LOTE);
      const total: Resultado = { novas: 0, completadas: 0, ignoradas: 0, analisadas: 0 };
      for (let i = 0; i < lotes.length; i++) {
        setProgresso(`Importando... lote ${i + 1} de ${lotes.length}`);
        const resposta = await fetch("/api/estatisticas-musicais/importar-spotify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(lotes[i]),
        });
        const dados = await resposta.json().catch(() => ({}));
        if (!resposta.ok) throw new Error(dados.mensagem || "Não foi possível importar o histórico.");
        total.novas += dados.novas ?? 0;
        total.completadas += dados.completadas ?? 0;
        total.ignoradas += dados.ignoradas ?? 0;
        total.analisadas += dados.analisadas ?? 0;
      }

      setMensagem(
        `Importação concluída: ${total.novas.toLocaleString("pt-BR")} reproduções novas e ` +
          `${total.completadas.toLocaleString("pt-BR")} já registradas completadas com o tempo real. ` +
          `${(total.ignoradas + descartadas).toLocaleString("pt-BR")} itens ignorados (podcasts, pulos, repetidos ou já importados).`,
      );
      setArquivos([]);
      if (entrada.current) entrada.current.value = "";
    } catch (e) {
      setErro(true);
      setMensagem(e instanceof Error ? e.message : "Falha na importação.");
    } finally {
      setProgresso("");
      setCarregando(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[#1ed760]/20 bg-[#1ed760]/[0.04] p-5">
      <h2 className="font-semibold">Importar histórico do Spotify</h2>
      <p className="mt-2 text-sm leading-6 text-white/50">
        A API do Spotify só mostra as últimas 50 músicas e não informa quanto tempo você ouviu. Para trazer
        suas horas de anos anteriores, peça o seu histórico em{" "}
        <a href="https://www.spotify.com/account/privacy/" target="_blank" rel="noreferrer" className="text-[#1ed760] hover:underline">
          Spotify → Privacidade da conta
        </a>{" "}
        (opção <strong className="font-medium text-white/70">Extended streaming history</strong>). O Spotify envia por
        e-mail um .zip, que pode levar alguns dias. Depois é só selecionar o arquivo aqui.
      </p>
      <p className="mt-2 text-xs leading-5 text-white/40">
        Aceitamos o .zip inteiro ou os arquivos Streaming_History_Audio_*.json. O arquivo é lido no seu navegador e
        enviamos só música, data e tempo tocado. Trechos de menos de {MINIMO_MS / 1000} s (pulos) e podcasts são ignorados.
        Importar o mesmo arquivo de novo não duplica nada.
      </p>
      <form onSubmit={importar} className="mt-4 flex flex-col gap-3 sm:flex-row">
        <input
          ref={entrada}
          type="file"
          multiple
          accept=".zip,.json,application/zip,application/json"
          onChange={(e) => setArquivos(Array.from(e.target.files ?? []))}
          className="min-w-0 flex-1 text-sm text-white/60 file:mr-3 file:rounded-lg file:border-0 file:bg-[#1ed760]/15 file:px-3 file:py-2 file:text-[#8cf0ad]"
        />
        <button
          disabled={arquivos.length === 0 || carregando}
          className="rounded-xl bg-[#1ed760] px-4 py-2.5 text-sm font-semibold text-black disabled:cursor-not-allowed disabled:opacity-40"
        >
          {carregando ? "Importando..." : "Importar histórico"}
        </button>
      </form>
      {progresso && <p role="status" className="mt-3 text-sm text-white/55">{progresso}</p>}
      {mensagem && (
        <p role={erro ? "alert" : "status"} className={`mt-3 text-sm ${erro ? "text-red-300" : "text-white/70"}`}>
          {mensagem}
        </p>
      )}
    </section>
  );
}
