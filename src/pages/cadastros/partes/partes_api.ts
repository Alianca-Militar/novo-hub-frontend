import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

/** Espelha o ParteSerializer do backend (apps/cadastros/api/serializers_produtos.py). */
export interface Parte {
  id: number;
  nome: string;
  descricao: string;
  ativo: boolean;
  atualizado_em: string;
}

export type DadosParte = Pick<Parte, "nome" | "descricao">;

const CHAVE = ["cadastros", "partes"] as const;

export function usePartes() {
  return useQuery({
    queryKey: CHAVE,
    queryFn: ({ signal }) => api.get<Parte[]>("/cadastros/partes/", { sinal: signal }),
  });
}

/** Cria (sem id) ou altera (com id) uma parte. */
export function useSalvarParte(id?: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: Partial<DadosParte>) =>
      id === undefined
        ? api.post<Parte>("/cadastros/partes/", dados)
        : api.patch<Parte>(`/cadastros/partes/${id}/`, dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useAlterarStatusParte() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ativo }: { id: number; ativo: boolean }) =>
      api.patch<Parte>(`/cadastros/partes/${id}/`, { ativo }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}
