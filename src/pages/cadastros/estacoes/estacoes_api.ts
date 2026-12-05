import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

/** Espelha o EstacaoSerializer do backend (apps/cadastros/api/serializers_estacoes.py). */
export interface Estacao {
  id: number;
  nome: string;
  setor: number;
  setor_nome: string;
  descricao: string;
  ativo: boolean;
  atualizado_em: string;
}

export interface DadosEstacao {
  nome: string;
  setor: number | null;
  descricao: string;
}

const CHAVE = ["cadastros", "estacoes"] as const;

export function useEstacoes() {
  return useQuery({
    queryKey: CHAVE,
    queryFn: ({ signal }) => api.get<Estacao[]>("/cadastros/estacoes/", { sinal: signal }),
  });
}

/** Cria (sem id) ou altera (com id) uma estação. */
export function useSalvarEstacao(id?: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: Partial<DadosEstacao>) =>
      id === undefined
        ? api.post<Estacao>("/cadastros/estacoes/", dados)
        : api.patch<Estacao>(`/cadastros/estacoes/${id}/`, dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useAlterarStatusEstacao() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ativo }: { id: number; ativo: boolean }) =>
      api.patch<Estacao>(`/cadastros/estacoes/${id}/`, { ativo }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}
