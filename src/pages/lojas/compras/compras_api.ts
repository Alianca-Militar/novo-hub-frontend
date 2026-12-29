import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

/** Espelha apps/lojas/api/views_compras.py. */
export type StatusSC = "pendente" | "aprovada" | "reprovada" | "cancelada" | "concluida";

export interface ResumoSC {
  id: number;
  codigo: string;
  loja: { id: number; nome: string; sigla: string | null };
  fornecedor: { id: number; nome: string; documento: string };
  valor_total: string;
  itens: number | null;
  status: StatusSC;
  status_rotulo: string;
  aprovacao_automatica: boolean;
  tarjeta: boolean;
  decidido_em: string | null;
  decidido_por: string | null;
  motivo_reprovacao: string;
  criado_por: string | null;
  criado_em: string;
}

export interface DetalheSC extends Omit<ResumoSC, "itens"> {
  contato: string;
  condicao_pagamento: string;
  prazo_entrega: string;
  regime_tributacao: string;
  observacoes: string;
  itens: {
    id: number;
    produto: { id: number; codigo: string };
    descricao: string;
    quantidade: number;
    preco_unitario: string;
    subtotal: string;
  }[];
  historico: { acao: string; descricao: string; usuario: string | null; criado_em: string }[];
}

export interface FornecedorBusca {
  id: number;
  sap_codigo: string;
  nome: string;
  nome_fantasia: string;
  documento: string;
  telefone: string;
  email: string;
}

export interface ProdutoLojaBusca {
  id: number;
  codigo: string;
  descricao: string;
}

export interface NovaSC {
  loja: number;
  fornecedor: number;
  contato: string;
  condicao_pagamento: string;
  prazo_entrega: string;
  regime_tributacao: string;
  observacoes: string;
  itens: { produto: number; quantidade: number; preco_unitario: string }[];
}

export const CLASSE_STATUS_SC: Record<StatusSC, string> = {
  pendente: "destaque",
  aprovada: "sucesso",
  reprovada: "perigo",
  cancelada: "neutra",
  concluida: "",
};

const CHAVE = ["lojas", "compras"] as const;

export function useSolicitacoes(loja: number, status: string) {
  return useQuery({
    queryKey: [...CHAVE, loja, status],
    queryFn: ({ signal }) => {
      const p = new URLSearchParams({ loja: String(loja) });
      if (status) p.set("status", status);
      return api.get<ResumoSC[]>(`/lojas/compras/?${p}`, { sinal: signal });
    },
  });
}

export function useSolicitacao(id: number) {
  return useQuery({
    queryKey: [...CHAVE, "sc", id],
    queryFn: ({ signal }) => api.get<DetalheSC>(`/lojas/compras/${id}/`, { sinal: signal }),
  });
}

export function useCriarSolicitacao() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (dados: NovaSC) => api.post<DetalheSC>("/lojas/compras/", dados),
    onSuccess: () => void cliente.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useCancelarSolicitacao(id: number) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (motivo: string) => api.post<DetalheSC>(`/lojas/compras/${id}/cancelar/`, { motivo }),
    onSuccess: (sc) => {
      cliente.setQueryData([...CHAVE, "sc", id], sc);
      void cliente.invalidateQueries({ queryKey: CHAVE });
    },
  });
}

export function useBuscaFornecedor(busca: string) {
  return useQuery({
    queryKey: [...CHAVE, "fornecedores", busca],
    queryFn: ({ signal }) =>
      api.get<FornecedorBusca[]>(`/lojas/compras/fornecedores/?busca=${encodeURIComponent(busca)}`, {
        sinal: signal,
      }),
    enabled: busca.length >= 2,
  });
}

export function useBuscaProdutoLoja(busca: string) {
  return useQuery({
    queryKey: [...CHAVE, "produtos", busca],
    queryFn: ({ signal }) =>
      api.get<ProdutoLojaBusca[]>(`/lojas/compras/produtos/?busca=${encodeURIComponent(busca)}`, {
        sinal: signal,
      }),
    enabled: busca.length >= 2,
  });
}

/** "987.2" → "R$ 987,20". */
export function reais(valor: string | number) {
  return Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function dataHora(iso: string | null) {
  return iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";
}

export function decisao(
  sc: Pick<ResumoSC, "status" | "aprovacao_automatica" | "tarjeta" | "decidido_por" | "decidido_em">,
) {
  if (!sc.decidido_em) return "—";
  if (sc.aprovacao_automatica)
    return `Aprovação automática${sc.tarjeta ? " (tarjeta)" : ""} · ${dataHora(sc.decidido_em)}`;
  return `${sc.decidido_por ?? ""} · ${dataHora(sc.decidido_em)}`;
}
