export type ItemMaisOuvido = {
  nome: string;
  artista?: string;
  capa?: string;
  reproducoes: number;
  minutos: number;
};

export type MaisOuvidos = {
  periodo: string;
  artistas: ItemMaisOuvido[];
  albuns: ItemMaisOuvido[];
  faixas: ItemMaisOuvido[];
};

export const PERIODOS_MAIS_OUVIDOS = [
  { valor: "30d", rotulo: "30 dias" },
  { valor: "6m", rotulo: "6 meses" },
  { valor: "1a", rotulo: "1 ano" },
  { valor: "tudo", rotulo: "Tudo" },
] as const;

export function temMaisOuvidos(dados: MaisOuvidos | null | undefined): dados is MaisOuvidos {
  return !!dados && (dados.artistas.length > 0 || dados.albuns.length > 0 || dados.faixas.length > 0);
}
