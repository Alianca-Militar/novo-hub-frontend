import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

export type TipoSetor = "producao" | "estoque";

/** Espelha o SetorSerializer do backend (apps/cadastros/api/serializers.py). */
export interface Setor {
  id: number;
  nome: string;
  /** Identificador fixo usado pelo sistema (ex.: "corte"); não muda depois de criado. */
  codigo: string;
  tipo: TipoSetor;
  tipo_rotulo: string;
  /** Posição no fluxo da produção. */
  ordem: number;
  descricao: string;
  ativo: boolean;
  atualizado_em: string;
}

export type DadosSetor = Pick<Setor, "nome" | "codigo" | "tipo" | "descricao">;

const CHAVE = ["cadastros", "setores"] as const;

export function useSetores() {
  return useQuery({
    queryKey: CHAVE,
    queryFn: ({ signal }) => api.get<Setor[]>("/cadastros/setores/", { sinal: signal }),
  });
}

/** Cria (sem id) ou altera (com id) um setor. */
export function useSalvarSetor(id?: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: Partial<DadosSetor>) =>
      id === undefined
        ? api.post<Setor>("/cadastros/setores/", dados)
        : api.patch<Setor>(`/cadastros/setores/${id}/`, dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useAlterarStatusSetor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ativo }: { id: number; ativo: boolean }) =>
      api.patch<Setor>(`/cadastros/setores/${id}/`, { ativo }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

/** Salva a nova ordem do fluxo (todos os ids). */
export function useReordenarSetores() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: number[]) => api.post<Setor[]>("/cadastros/setores/reordenar/", { ids }),
    onSuccess: (setores) => queryClient.setQueryData(CHAVE, setores),
  });
}
