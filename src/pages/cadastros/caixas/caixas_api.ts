import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

import type { Pagina } from "../produtos/produtos_api";

/** Espelha o UsoCaixaSerializer do backend (apps/cadastros/api/serializers_caixas.py). */
export interface UsoCaixa {
  id: number;
  /** "10000 · CALCA TATICA" ou null (uso sem referência). */
  referencia: string | null;
  aberto_em: string;
  aberto_por: string | null;
  fechado_em: string | null;
  fechado_por: string | null;
  fechamento: "" | "conferencia" | "manual";
  fechamento_rotulo: string;
  motivo: string;
}

/** Espelha o CaixaSerializer do backend. */
export interface Caixa {
  id: number;
  numero: number;
  /** Código da etiqueta (CX00001): o que o leitor lê. */
  codigo: string;
  observacoes: string;
  ativo: boolean;
  em_uso: boolean;
  uso_atual: UsoCaixa | null;
  atualizado_em: string;
}

export interface CaixaDetalhe extends Caixa {
  /** Últimos usos, do mais recente para o mais antigo. */
  usos: UsoCaixa[];
}

export interface FiltrosCaixas {
  busca: string;
  situacao: "" | "livres" | "em_uso" | "inativas";
  pagina: number;
}

export const POR_PAGINA = 100;
export const MAXIMO_POR_VEZ = 500;

const CHAVE = ["cadastros", "caixas"] as const;

export function useCaixas(filtros: FiltrosCaixas) {
  const params = new URLSearchParams();
  if (filtros.busca.trim()) params.set("busca", filtros.busca.trim());
  if (filtros.situacao) params.set("situacao", filtros.situacao);
  if (filtros.pagina > 1) params.set("page", String(filtros.pagina));
  const query = params.toString() ? `?${params}` : "";
  return useQuery({
    queryKey: [...CHAVE, query],
    queryFn: ({ signal }) => api.get<Pagina<Caixa>>(`/cadastros/caixas/${query}`, { sinal: signal }),
    placeholderData: keepPreviousData,
  });
}

export function useCaixa(id: number | null) {
  return useQuery({
    queryKey: [...CHAVE, "detalhe", id],
    queryFn: ({ signal }) => api.get<CaixaDetalhe>(`/cadastros/caixas/${id}/`, { sinal: signal }),
    enabled: id !== null,
  });
}

export function useGerarCaixas() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (quantidade: number) => api.post<Caixa[]>("/cadastros/caixas/gerar/", { quantidade }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useSalvarCaixa(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: Partial<Pick<Caixa, "observacoes" | "ativo">>) =>
      api.patch<Caixa>(`/cadastros/caixas/${id}/`, dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

/** Fecha o uso da caixa à mão (com motivo), quando ela saiu do fluxo normal da conferência. */
export function useLiberarCaixa(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (motivo: string) => api.post<CaixaDetalhe>(`/cadastros/caixas/${id}/liberar/`, { motivo }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}
