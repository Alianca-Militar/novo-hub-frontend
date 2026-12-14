import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

/** As tabelas auxiliares (rotas em /cadastros/tabelas/<tabela>/). */
export type Tabela = "grupos" | "categorias" | "subcategorias" | "tipos-corporacao" | "corporacoes";

/** Espelha os serializers de apps/cadastros/api/serializers_tabelas.py. */
export interface ItemTabela {
  id: number;
  nome: string;
  ativo: boolean;
  /** Quantas referências usam. Com uso, não exclui: desativa. */
  referencias: number;
  /** Subcategoria: a categoria dela. */
  categoria?: number;
  /** Corporação: o tipo dela. */
  tipo?: number;
}

export type DadosItem = Partial<Pick<ItemTabela, "nome" | "ativo" | "categoria" | "tipo">>;

const CHAVE = ["cadastros", "tabelas"] as const;
/** Os dropdowns da referência vêm das tabelas: mudou aqui, recarrega lá. */
const CHAVE_OPCOES = ["cadastros", "referencias", "opcoes"] as const;

export function useTabela(tabela: Tabela) {
  return useQuery({
    queryKey: [...CHAVE, tabela],
    queryFn: ({ signal }) => api.get<ItemTabela[]>(`/cadastros/tabelas/${tabela}/`, { sinal: signal }),
  });
}

function useInvalidar() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: CHAVE });
    void queryClient.invalidateQueries({ queryKey: CHAVE_OPCOES });
  };
}

/** Cria (sem id) ou altera (com id) um item. */
export function useSalvarItem(tabela: Tabela) {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: ({ id, dados }: { id?: number; dados: DadosItem }) =>
      id === undefined
        ? api.post<ItemTabela>(`/cadastros/tabelas/${tabela}/`, dados)
        : api.patch<ItemTabela>(`/cadastros/tabelas/${tabela}/${id}/`, dados),
    onSuccess: invalidar,
  });
}

export function useExcluirItem(tabela: Tabela) {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: (id: number) => api.delete<void>(`/cadastros/tabelas/${tabela}/${id}/`),
    onSuccess: invalidar,
  });
}
