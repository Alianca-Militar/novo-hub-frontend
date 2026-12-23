import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

import type { Kanban } from "../../tv/kanban/kanban_api";

/** Mesma chave do GET da TV (useKanban): as ações atualizam o quadro. */
const CHAVE_KANBAN = ["tv", "kanban"] as const;
const BASE = "/producao/kanban";

export interface NovoEnvio {
  faccionista: number;
  tipo_peca: string;
  /** "2.50" */
  valor_unitario: string;
  /** "2026-12-25" */
  prazo_retorno: string;
}

export interface Mover {
  tipo: "oc" | "op" | "pacote";
  /** OC, OP ou pacote (id do pacote, não do card). */
  id: number;
  /** Código do setor da coluna de destino. */
  para: string;
  envio?: number;
  novo_envio?: NovoEnvio;
}

function useAcao<T>(caminho: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: T) => api.post<null>(`${BASE}/${caminho}/`, dados),
    onSettled: () => queryClient.invalidateQueries({ queryKey: CHAVE_KANBAN }),
  });
}

/** Arrastou o card: faz o mesmo que a bipagem do setor. Recusa = ErroApi 400 {detail, motivo}. */
export const useMover = () => useAcao<Mover>("mover");
export const useFecharCorte = () => useAcao<{ id: number }>("fechar-corte");
export const useFecharEnvio = () => useAcao<{ id: number }>("fechar-envio");

/** Nova ordem dos cards de uma coluna (1º = mais prioritário). Já reordena na tela antes da resposta. */
export function usePriorizar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: { tipo: "oc" | "op"; ids: number[]; coluna: string }) =>
      api.post<null>(`${BASE}/priorizar/`, { tipo: dados.tipo, ids: dados.ids }),
    onMutate: ({ tipo, ids, coluna }) => {
      queryClient.setQueryData<Kanban>(CHAVE_KANBAN, (atual) =>
        atual
          ? {
              ...atual,
              colunas: atual.colunas.map((c) => {
                if (c.setor.codigo !== coluna) return c;
                const posicao = new Map(ids.map((id, i) => [id, i]));
                const ordenados = c.cards
                  .filter((card) => card.tipo === tipo && posicao.has(card.id))
                  .sort((a, b) => posicao.get(a.id)! - posicao.get(b.id)!);
                let i = 0;
                return {
                  ...c,
                  cards: c.cards.map((card) =>
                    card.tipo === tipo && posicao.has(card.id) ? ordenados[i++] : card,
                  ),
                };
              }),
            }
          : atual,
      );
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: CHAVE_KANBAN }),
  });
}

/** Opções do envio para a facção (as mesmas do coletor). */
export interface OpcoesEnvio {
  montando: {
    id: number;
    codigo: string;
    op: { id: number; codigo: string } | null;
    faccionista: { id: number; nome: string };
    tipo_peca: string;
    valor_unitario: string;
    prazo_retorno: string;
    enviadas: number;
  }[];
  faccionistas: { id: number; nome: string }[];
  tipos_peca: { tipo_peca: string; valor: string | null }[];
}

export function useOpcoesEnvio(ativo: boolean) {
  return useQuery({
    queryKey: ["outsourcing", "opcoes-kanban"],
    queryFn: ({ signal }) => api.get<OpcoesEnvio>("/producao/bipagens/outsourcing/", { sinal: signal }),
    enabled: ativo,
  });
}
