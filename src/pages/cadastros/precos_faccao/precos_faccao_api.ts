import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

/** Espelha o PrecoFaccaoSerializer do backend (apps/cadastros/api/serializers_faccoes.py). */
export interface PrecoFaccao {
  id: number;
  tipo_peca: string;
  descricao: string;
  /** Valor por peça ("12.50"); null = preço ainda não definido. */
  valor: string | null;
  atualizado_em: string;
}

export type DadosPrecoFaccao = Pick<PrecoFaccao, "tipo_peca" | "descricao" | "valor">;

const CHAVE = ["cadastros", "precos-faccao"] as const;

export function usePrecosFaccao() {
  return useQuery({
    queryKey: CHAVE,
    queryFn: ({ signal }) => api.get<PrecoFaccao[]>("/cadastros/precos-faccao/", { sinal: signal }),
  });
}

/** Cria (sem id) ou altera (com id) um tipo de peça da tabela. */
export function useSalvarPrecoFaccao(id?: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: DadosPrecoFaccao) =>
      id === undefined
        ? api.post<PrecoFaccao>("/cadastros/precos-faccao/", dados)
        : api.patch<PrecoFaccao>(`/cadastros/precos-faccao/${id}/`, dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useExcluirPrecoFaccao() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete<void>(`/cadastros/precos-faccao/${id}/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}
