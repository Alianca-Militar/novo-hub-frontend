import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { api } from "@/api";

/** Espelha o EstoqueView do backend (apps/producao/api/views_expedicao.py). */
export interface SaldoEstoque {
  produto: number;
  codigo: string;
  descricao: string;
  cor: string | null;
  tamanho: string | null;
  referencia: string | null;
  saldo: number;
}

export interface EntradaEstoque {
  id: number;
  criado_em: string;
  codigo: string;
  descricao: string;
  quantidade: number;
  caixa: string | null;
  op: string | null;
  usuario: string | null;
}

const CHAVE = ["producao", "estoque"] as const;

export function useSaldos(busca: string) {
  const query = busca.trim() ? `?${new URLSearchParams({ busca: busca.trim() })}` : "";
  return useQuery({
    queryKey: [...CHAVE, "saldos", query],
    queryFn: ({ signal }) => api.get<SaldoEstoque[]>(`/producao/estoque/${query}`, { sinal: signal }),
    placeholderData: keepPreviousData,
  });
}

export function useEntradas() {
  return useQuery({
    queryKey: [...CHAVE, "entradas"],
    queryFn: ({ signal }) => api.get<EntradaEstoque[]>("/producao/estoque/entradas/", { sinal: signal }),
  });
}
