import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

const CHAVE = ["producao", "produtividade"] as const;

export interface ReferenciaResumo {
  id: number;
  codigo: string;
  descricao: string;
}

/** Espelha apontamento.estado_das_faixas do backend. */
export interface FaixaApontada {
  inicio: string;
  fim: string;
  minutos_uteis: number;
  descricao: string;
  situacao: "futura" | "atual" | "pendente" | "lancada";
  linhas: { referencia: ReferenciaResumo; quantidade: number }[];
  total: number;
  lancado_em: string | null;
  lancado_por: string | null;
}

export interface DiaApontado {
  data: string;
  celulas: { id: number; nome: string; faixas: FaixaApontada[] }[];
}

export function useApontamentosDoDia(data: string) {
  return useQuery({
    queryKey: [...CHAVE, "apontamentos", data],
    queryFn: ({ signal }) => api.get<DiaApontado>(`/producao/apontamentos/?data=${data}`, { sinal: signal }),
    placeholderData: keepPreviousData,
  });
}

/** Correção do PCP (auditada). `linhas` vazia = a célula não produziu na faixa. */
export function useCorrigirApontamento() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: {
      estacao: number;
      data: string;
      inicio: string;
      linhas: { referencia: number; quantidade: number }[];
    }) => api.patch<{ faixas: FaixaApontada[] }>("/producao/apontamentos/", dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useBuscarReferencias(busca: string) {
  const termo = busca.trim();
  return useQuery({
    queryKey: [...CHAVE, "referencias", termo],
    queryFn: ({ signal }) =>
      api.get<ReferenciaResumo[]>(
        `/producao/bipagens/apontamento/referencias/?${new URLSearchParams({ busca: termo })}`,
        { sinal: signal },
      ),
    enabled: termo.length >= 2,
  });
}

export interface ProdutividadeProducao {
  de: string;
  ate: string;
  interna: {
    pecas: number;
    minutos: number;
    pecas_hora: number | null;
    celulas: {
      id: number;
      nome: string;
      pecas: number;
      minutos: number;
      faixas: number;
      pendentes: number;
      pecas_hora: number | null;
      referencias: (ReferenciaResumo & { pecas: number })[];
    }[];
    /** Peças e peças/hora de cada dia do período. */
    por_dia: { data: string; pecas: number; minutos: number; pecas_hora: number | null }[];
    /** Cada faixa (hora) somando os dias do período; `celulas`: peças por célula (id em texto). */
    por_faixa: {
      inicio: string;
      fim: string;
      pecas: number;
      minutos: number;
      pecas_hora: number | null;
      celulas: Record<string, number>;
    }[];
    /** Linha = subcategoria da referência (id null = "Sem linha"). */
    por_linha: {
      id: number | null;
      nome: string;
      pecas: number;
      celulas: Record<string, number>;
      referencias: (ReferenciaResumo & { pecas: number })[];
    }[];
  };
  outsourcing: {
    boas: number;
    faccoes: { id: number; nome: string; envios: number; boas: number; dias_medio: number | null }[];
  };
}

export interface ProdutividadeEmbalagem {
  de: string;
  ate: string;
  pecas: number;
  minutos: number;
  pecas_hora: number | null;
  pessoas: {
    id: number;
    nome: string | null;
    pecas: number;
    minutos: number;
    pecas_hora: number | null;
    dias: {
      data: string;
      pecas: number;
      primeira: string;
      ultima: string;
      minutos: number;
      pecas_hora: number | null;
    }[];
  }[];
  /** Só quando o período é um dia: peças por faixa, por pessoa (id em texto). */
  por_faixa:
    | { inicio: string; fim: string; minutos_uteis: number; pessoas: Record<string, number>; total: number }[]
    | null;
}

export function useProdutividadeProducao(de: string, ate: string) {
  return useQuery({
    queryKey: [...CHAVE, "producao", de, ate],
    queryFn: ({ signal }) =>
      api.get<ProdutividadeProducao>(`/producao/produtividade/producao/?de=${de}&ate=${ate}`, {
        sinal: signal,
      }),
    placeholderData: keepPreviousData,
  });
}

export function useProdutividadeEmbalagem(de: string, ate: string) {
  return useQuery({
    queryKey: [...CHAVE, "embalagem", de, ate],
    queryFn: ({ signal }) =>
      api.get<ProdutividadeEmbalagem>(`/producao/produtividade/embalagem/?de=${de}&ate=${ate}`, {
        sinal: signal,
      }),
    placeholderData: keepPreviousData,
  });
}

/** 125 → "2h05". */
export function horas(minutos: number) {
  return `${Math.floor(minutos / 60)}h${String(Math.round(minutos % 60)).padStart(2, "0")}`;
}

export const hoje = () => new Date().toLocaleDateString("sv-SE");
