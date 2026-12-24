import Link from "next/link";

export type Secao = { titulo: string; paragrafos: string[]; itens?: string[] };

const ATUALIZADO_EM = "21 de dezembro de 2026";

/** Layout comum dos documentos legais (termos e privacidade). */
export default function DocumentoLegal({ titulo, introducao, secoes }: { titulo: string; introducao: string; secoes: Secao[] }) {
  const email = process.env.CONTATO_EMAIL?.trim();
  return (
    <main className="min-h-dvh bg-[#08070d] px-4 py-10 text-white sm:px-6">
      <article className="mx-auto max-w-3xl">
        <Link href="/" className="text-sm text-violet-300 hover:text-violet-200">← Voltar ao início</Link>
        <h1 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl">{titulo}</h1>
        <p className="mt-2 text-sm text-white/40">Atualizado em {ATUALIZADO_EM}</p>
        <p className="mt-6 leading-7 text-white/70">{introducao}</p>

        {secoes.map((s, i) => (
          <section key={s.titulo} className="mt-9">
            <h2 className="text-xl font-semibold">{i + 1}. {s.titulo}</h2>
            {s.paragrafos.map((p) => <p key={p} className="mt-3 leading-7 text-white/65">{p}</p>)}
            {s.itens && (
              <ul className="mt-3 list-disc space-y-1.5 pl-6 leading-7 text-white/65 marker:text-violet-400">
                {s.itens.map((item) => <li key={item}>{item}</li>)}
              </ul>
            )}
          </section>
        ))}

        <section className="mt-9 border-t border-white/10 pt-6">
          <h2 className="text-xl font-semibold">Contato</h2>
          <p className="mt-3 leading-7 text-white/65">
            Dúvidas, pedidos sobre seus dados, denúncias de conteúdo ou problemas com a sua conta:{" "}
            {email ? <a className="text-violet-300 underline-offset-4 hover:underline" href={`mailto:${email}`}>{email}</a> : "fale com a equipe do SoundProfile pelos canais divulgados no site e no aplicativo"}.
          </p>
          <p className="mt-3 text-sm text-white/40">
            Veja também: <Link className="text-violet-300 hover:underline" href="/termos">Termos de uso</Link> · <Link className="text-violet-300 hover:underline" href="/privacidade">Política de privacidade</Link>
          </p>
        </section>
      </article>
    </main>
  );
}
