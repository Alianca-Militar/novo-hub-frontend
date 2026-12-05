/** Partes da ficha que dá para escolher na impressão. */
export type ParteImpressao =
  "capa" | "imagens" | "observacoes" | "materias" | "fluxo" | "roteiro" | "partes" | "custo" | "matriz";

export const PARTES_IMPRESSAO: { valor: ParteImpressao; rotulo: string; ajuda: string }[] = [
  { valor: "capa", rotulo: "Capa", ajuda: "Dados do produto, foto, composição e status" },
  { valor: "imagens", rotulo: "Imagens", ajuda: "Etiqueta principal e desenho técnico" },
  { valor: "observacoes", rotulo: "Observações", ajuda: "Descrição do produto e observações" },
  { valor: "materias", rotulo: "Matérias-primas", ajuda: "Consumo por unidade" },
  { valor: "fluxo", rotulo: "Fluxo de produção", ajuda: "Setores na ordem" },
  { valor: "roteiro", rotulo: "Roteiro operacional", ajuda: "Processos, máquinas e tempos" },
  { valor: "partes", rotulo: "Partes do corte", ajuda: "Partes e quantidades" },
  {
    valor: "matriz",
    rotulo: "Matriz da cronoanálise (2ª página)",
    ajuda: "A planilha com os ciclos, em página deitada",
  },
  {
    valor: "custo",
    rotulo: "Custos",
    ajuda: "Preços das matérias-primas, custo dos processos, custo total e preço sugerido",
  },
];

const CHAVE_LOCAL = "hub.ficha.impressao";

/**
 * Última escolha (neste navegador), menos os custos: esses começam sempre desmarcados, para não sair por
 * descuido numa ficha que vai para a produção.
 */
export function escolhaInicial(): Set<ParteImpressao> {
  const padrao = PARTES_IMPRESSAO.map((p) => p.valor).filter((p) => p !== "custo" && p !== "matriz");
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_LOCAL) ?? "null") as ParteImpressao[] | null;
    if (Array.isArray(salvo)) return new Set(salvo.filter((p) => p !== "custo"));
  } catch {
    // sem localStorage (janela privada etc.): usa o padrão
  }
  return new Set(padrao);
}

export function lembrarEscolha(partes: Set<ParteImpressao>) {
  try {
    localStorage.setItem(CHAVE_LOCAL, JSON.stringify([...partes].filter((p) => p !== "custo")));
  } catch {
    // não lembrar não atrapalha a impressão
  }
}
