import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { api } from "@/api";

/** Espelha o TemposView do backend (apps/producao/api/views_relatorios.py e apps/producao/tempos.py). */
export interface EtapaTempo {
  chave: string;
  nome: string;
  /** true = espera entre etapas (fila/estoque); false = o setor trabalhando. */
  fila: boolean;
}

export interface Medida {
  minutos: number;
  /** Ainda não terminou: o tempo conta até agora. */
  andamento: boolean;
}

export interface ResumoEtapa extends EtapaTempo {
  /** OPs que já terminaram a etapa (entram na média). */
  ops: number;
  media: number | null;
  maior: { minutos: number; op: string } | null;
  /** OPs na etapa agora. */
  andamento: number;
}

export interface TempoOp {
  id: number;
  codigo: string;
  referencia: string;
  descricao: string;
  status: string;
  status_rotulo: string;
  destino: "interno" | "outsourcing";
  criada_em: string;
  etapas: Record<string, Medida | null>;
  total: Medida | null;
}

export interface RelatorioTempos {
  de: string;
  ate: string;
  etapas: EtapaTempo[];
  resumo: ResumoEtapa[];
  ops: TempoOp[];
}

export type SituacaoOps = "todas" | "andamento" | "finalizadas";

export function useRelatorioTempos(de: string, ate: string, situacao: SituacaoOps) {
  return useQuery({
    queryKey: ["producao", "relatorios", "tempos", de, ate, situacao],
    queryFn: ({ signal }) =>
      api.get<RelatorioTempos>(`/producao/relatorios/tempos/?${new URLSearchParams({ de, ate, situacao })}`, {
        sinal: signal,
      }),
    placeholderData: keepPreviousData,
  });
}

/** 45 → "45 min"; 200 → "3h20"; 3000 → "2d 2h". */
export function duracao(minutos: number) {
  if (minutos < 60) return `${Math.round(minutos)} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `${horas}h${String(Math.round(minutos % 60)).padStart(2, "0")}`;
  return `${Math.floor(horas / 24)}d ${horas % 24}h`;
}
