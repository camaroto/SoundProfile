// Molduras, balões e enfeites que o usuário pode escolher no perfil. Esta é a lista permitida:
// o servidor só grava ids que estão aqui (nunca confia no que vem do formulário).
// Sem imports, para servir tanto ao servidor quanto ao navegador.

export const MOLDURAS = [
  { id: "kraken", nome: "Kraken", descricao: "Tentáculos, bolhas e uma bússola flutuando ao redor do perfil.", cores: "from-teal-500 via-cyan-700 to-rose-600" },
  { id: "sakura", nome: "Sakura", descricao: "Flores de cerejeira e pétalas caindo ao redor do perfil.", cores: "from-pink-300 via-pink-500 to-rose-700" },
  { id: "chorao", nome: "Chorão", descricao: "Uma homenagem ao Charlie Brown Jr., com elementos urbanos.", cores: "from-zinc-900 via-zinc-700 to-amber-500" },
  { id: "dragao", nome: "Dragão", descricao: "Dragões animados, fogo e detalhes em vermelho e dourado.", cores: "from-red-950 via-red-700 to-amber-400" },
  { id: "estrelas", nome: "Estrelas", descricao: "Uma colagem de estrelas coloridas em estilo adesivo.", cores: "from-blue-950 via-indigo-600 to-yellow-300" },
  { id: "gotica", nome: "Gótica", descricao: "Uma moldura de estética gótica com detalhes escuros.", cores: "from-zinc-950 via-purple-950 to-fuchsia-800" },
  { id: "japao", nome: "Japão", descricao: "Elementos tradicionais japoneses, lanternas, carpas e Monte Fuji.", cores: "from-red-800 via-slate-700 to-amber-300" },
  { id: "espadas", nome: "Espadas", descricao: "Moldura animada com espadas.", cores: "from-slate-500 via-zinc-800 to-cyan-300" },
  { id: "lula", nome: "Lula", descricao: "Moldura animada com tema de lula.", cores: "from-blue-950 via-cyan-700 to-violet-400" },
  { id: "lunar", nome: "Lunar", descricao: "Moldura animada com tema lunar.", cores: "from-indigo-950 via-violet-800 to-slate-300" },
] as const;

export type IdMoldura = (typeof MOLDURAS)[number]["id"];

export const BALOES = [
  { id: "reticencias", nome: "Digitando…", animado: true, arquivo: "balao.png" },
  { id: "wtf", nome: "WTF?", animado: false, arquivo: "balao-wtf.png" },
  { id: "simbolos", nome: "#@%&!", animado: false, arquivo: "balao-simbolos.png" },
  { id: "fuck", nome: "FUCK", animado: false, arquivo: "balao-fuck.png" },
] as const;

export type IdBalao = (typeof BALOES)[number]["id"];

// Enfeites que ficam sobre a foto de perfil. O desenho de cada um está em balao.tsx.
export const ENFEITES = [
  { id: "cigarro", nome: "Cigarro", descricao: "Animado, com fumaça" },
  { id: "anjo", nome: "Anjo", descricao: "Auréola e asinhas animadas" },
] as const;

export type IdEnfeite = (typeof ENFEITES)[number]["id"];

export function lerMoldura(valor: unknown): IdMoldura | null {
  return MOLDURAS.find((m) => m.id === valor)?.id ?? null;
}

export function lerBalao(valor: unknown): IdBalao | null {
  return BALOES.find((b) => b.id === valor)?.id ?? null;
}

export function lerEnfeite(valor: unknown): IdEnfeite | null {
  return ENFEITES.find((e) => e.id === valor)?.id ?? null;
}
