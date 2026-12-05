/**
 * Contas da cronoanálise para a prévia na janela do processo (antes de salvar). As que valem são as do
 * backend (apps/cadastros/fichas.py); aqui é a mesma fórmula.
 */

export const MAXIMO_CICLOS = 10;
const MINUTOS_POR_DIA = 480;

/** Ciclo como a planilha: minutos e segundos digitados separados. */
export interface Ciclo {
  min: string;
  seg: string;
}

export function ciclosParaTela(segundos: (number | null)[]): Ciclo[] {
  return Array.from({ length: MAXIMO_CICLOS }, (_, i) => {
    const valor = segundos[i];
    if (valor === null || valor === undefined) return { min: "", seg: "" };
    return { min: String(Math.floor(valor / 60)), seg: String(valor % 60) };
  });
}

/** Ciclo vazio (min e seg em branco) = não medido. */
export function ciclosParaSegundos(ciclos: Ciclo[]): (number | null)[] {
  const segundos = ciclos.map((c) =>
    c.min.trim() === "" && c.seg.trim() === "" ? null : Number(c.min || 0) * 60 + Number(c.seg || 0),
  );
  while (segundos.length && segundos[segundos.length - 1] === null) segundos.pop();
  return segundos;
}

export interface Previa {
  tempoMedio: number | null;
  tempoPadrao: number | null;
  tempoTotal: number | null;
  producaoHora: number | null;
  producaoDia: number | null;
}

export function calcular(
  segundos: (number | null)[],
  repeticao: number,
  ritmo: number,
  tolerancia: number,
  tempoInformado: number | null,
): Previa {
  const medidos = segundos.filter((s): s is number => s !== null);
  const media = medidos.length ? medidos.reduce((a, b) => a + b, 0) / medidos.length / 60 : null;
  const padrao = media !== null ? media * (ritmo / 100) * (1 + tolerancia / 100) : tempoInformado;
  const total = padrao !== null ? padrao * repeticao : null;
  return {
    tempoMedio: media !== null ? media * repeticao : null,
    tempoPadrao: padrao,
    tempoTotal: total,
    producaoHora: total ? 60 / total : null,
    producaoDia: total ? MINUTOS_POR_DIA / total : null,
  };
}

/** "1:05" a partir de segundos; vazio se o ciclo não foi medido. */
export function minSeg(segundos: number | null | undefined): string {
  if (segundos === null || segundos === undefined) return "";
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, "0")}`;
}
