import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

import type { DetalheSC, ResumoSC } from "../compras/compras_api";

/** Espelha apps/lojas/api/views_conferencia.py. */
export interface ItemNota {
  id: number;
  numero: number;
  codigo_fornecedor: string;
  descricao: string;
  ean: string;
  unidade: string;
  quantidade: string;
  valor_unitario: string;
  valor_total: string;
  produto: { id: number; codigo: string; descricao: string } | null;
  fator: string;
  quantidade_convertida: string;
  quantidade_conferida: string | null;
  origem: "" | "depara" | "ean" | "manual";
}

export interface NotaConferencia {
  id: number;
  chave: string;
  numero: string;
  serie: string;
  emissao: string | null;
  emitente: { cnpj: string; nome: string };
  valor_total: string;
  avisos: string[];
  status: "conferindo" | "conferida";
  status_rotulo: string;
  chegou_em: string;
  chegou_por: string | null;
  conferida_em: string | null;
  conferida_por: string | null;
  itens: ItemNota[];
}

export interface Divergencia {
  produto: number;
  codigo: string;
  descricao: string;
  pedida: string;
  na_nota: string;
  conferida: string;
  preco_pedido: string | null;
  preco_nota: string | null;
  problemas: string[];
}

export interface ConferenciaSC extends DetalheSC {
  notas: NotaConferencia[];
  divergencias: Divergencia[];
}

export type ResumoConferencia = ResumoSC & { notas: number; notas_conferidas: number };

const CHAVE = ["lojas", "conferencia"] as const;

export function useConferencias(loja: number, situacao: "abertas" | "concluidas") {
  return useQuery({
    queryKey: [...CHAVE, loja, situacao],
    queryFn: ({ signal }) =>
      api.get<ResumoConferencia[]>(`/lojas/conferencia/?loja=${loja}&situacao=${situacao}`, {
        sinal: signal,
      }),
  });
}

export function useConferencia(id: number) {
  return useQuery({
    queryKey: [...CHAVE, "sc", id],
    queryFn: ({ signal }) => api.get<ConferenciaSC>(`/lojas/conferencia/${id}/`, { sinal: signal }),
  });
}

/** Ações da conferência; todas devolvem a SC atualizada. */
export function useAcaoConferencia(id: number) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: ({ caminho, dados }: { caminho: string; dados?: object }) =>
      api.post<ConferenciaSC>(`/lojas/conferencia/${caminho}`, dados ?? {}),
    onSuccess: (sc) => {
      cliente.setQueryData([...CHAVE, "sc", id], sc);
      void cliente.invalidateQueries({ queryKey: CHAVE });
      void cliente.invalidateQueries({ queryKey: ["lojas", "compras"] });
    },
  });
}

export const ORIGEM: Record<ItemNota["origem"], string> = {
  "": "",
  depara: "de-para",
  ean: "código de barras",
  manual: "manual",
};

/** "12.5" → "12,5". */
export function qtd(valor: string | null) {
  return valor === null ? "" : Number(valor).toLocaleString("pt-BR", { maximumFractionDigits: 4 });
}
