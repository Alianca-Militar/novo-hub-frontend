import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";
import type { DetalhePicking, Picking } from "@/pages/estoque/estoque_api";

/** Espelha apps/lojas/api/views_nf.py: as cargas das lojas esperando a NF. */
export type SituacaoNf = "pendente" | "devolvida" | "liberada" | "todas";

const CHAVE = ["financeiro", "nf"] as const;

export function useNfs(situacao: SituacaoNf) {
  return useQuery({
    queryKey: [...CHAVE, situacao],
    queryFn: ({ signal }) =>
      api.get<Picking[]>(`/lojas/nf-pendentes/?situacao=${situacao}`, { sinal: signal }),
  });
}

export function useNf(id: number) {
  return useQuery({
    queryKey: [...CHAVE, "carga", id],
    queryFn: ({ signal }) => api.get<DetalhePicking>(`/lojas/nf-pendentes/${id}/`, { sinal: signal }),
  });
}

export function useAcaoNf(id: number) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: ({ acao, dados }: { acao: "liberar" | "devolver"; dados: object }) =>
      api.post<DetalhePicking>(`/lojas/nf-pendentes/${id}/${acao}/`, dados),
    onSuccess: (carga) => {
      cliente.setQueryData([...CHAVE, "carga", id], carga);
      void cliente.invalidateQueries({ queryKey: CHAVE });
      void cliente.invalidateQueries({ queryKey: ["estoque"] });
      void cliente.invalidateQueries({ queryKey: ["lojas"] });
    },
  });
}
