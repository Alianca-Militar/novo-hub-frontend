import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

/** Espelha apps/lojas/api/views_pedidos.py. */
export interface ProdutoPedido {
  id: number;
  codigo: string;
  descricao: string;
  referencia: string | null;
  cor: string | null;
  tamanho: string | null;
}

export interface ProdutoBusca extends ProdutoPedido {
  personalizacao: boolean;
  disponivel: number;
}

export type TipoItem = "padrao" | "personalizado" | "bordado";

export interface Camisa {
  id: number;
  produto_base: ProdutoPedido;
  texto: string;
  quantidade: number;
  observacao: string;
  bordada: boolean;
}

export interface ItemPedido {
  id: number;
  tipo: TipoItem;
  tipo_rotulo: string;
  produto: ProdutoPedido | null;
  quantidade: number;
  reservada: number;
  pendente_producao: number;
  em_picking: number;
  liberada_nf: number;
  atendida: number;
  observacao: string;
  camisas: Camisa[];
}

export type TipoPedido = "normal" | "personalizado";

export interface ResumoPedido {
  id: number;
  codigo: string;
  /** normal: produtos padrão e camisas bordadas; personalizado: só personalizados. */
  tipo: TipoPedido;
  loja: { id: number; nome: string; sigla: string | null };
  status: string;
  status_rotulo: string;
  urgente: boolean;
  data_limite: string | null;
  observacao: string;
  criado_por: string | null;
  criado_em: string;
  enviado_em: string | null;
  pecas: number | null;
  reservadas: number | null;
  pendentes: number | null;
}

export interface Pedido extends ResumoPedido {
  itens: ItemPedido[];
  historico: { acao: string; descricao: string; usuario: string | null; criado_em: string }[];
}

export interface DashboardLoja {
  por_status: Record<string, number>;
  abertos: number;
  aguardando_producao: number;
  parcialmente_reservados: number;
  em_picking: number;
  aguardando_nf: number;
  /** NF liberada: pronto para a loja buscar/receber. */
  pronto_coleta: number;
  finalizados_mes: number;
  urgentes: number;
  rascunhos: number;
  pecas: number;
  reservadas: number;
  pendentes: number;
  ultimos: ResumoPedido[];
}

export const CLASSE_STATUS: Record<string, string> = {
  rascunho: "neutra",
  enviado: "",
  parcialmente_reservado: "destaque",
  reservado: "sucesso",
  aguardando_producao: "destaque",
  parcialmente_atendido: "destaque",
  em_picking: "",
  aguardando_nf: "",
  nf_liberada: "sucesso",
  finalizado: "sucesso",
  cancelado: "perigo",
};

export const nomeProduto = (p: ProdutoPedido) =>
  [p.codigo, p.descricao, p.cor, p.tamanho].filter(Boolean).join(" · ");

export const dataHora = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";

export const dataCurta = (iso: string | null) =>
  iso ? iso.slice(0, 10).split("-").reverse().join("/") : "—";

const CHAVE = ["lojas", "pedidos"] as const;

export function usePedidos(loja: number, situacao: "" | "historico", tipo?: TipoPedido) {
  const params = new URLSearchParams({
    loja: String(loja),
    ...(situacao ? { situacao } : {}),
    ...(tipo ? { tipo } : {}),
  });
  return useQuery({
    queryKey: [...CHAVE, "lista", params.toString()],
    queryFn: ({ signal }) => api.get<ResumoPedido[]>(`/lojas/pedidos/?${params}`, { sinal: signal }),
    placeholderData: keepPreviousData,
  });
}

export function usePedido(id: number) {
  return useQuery({
    queryKey: [...CHAVE, "detalhe", id],
    queryFn: ({ signal }) => api.get<Pedido>(`/lojas/pedidos/${id}/`, { sinal: signal }),
  });
}

export function useDashboardLoja(loja: number) {
  return useQuery({
    queryKey: [...CHAVE, "dashboard", loja],
    queryFn: ({ signal }) => api.get<DashboardLoja>(`/lojas/dashboard/?loja=${loja}`, { sinal: signal }),
    refetchInterval: 60_000,
  });
}

export function useCriarPedido() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: {
      loja: number;
      tipo: TipoPedido;
      urgente: boolean;
      data_limite: string | null;
      observacao: string;
    }) => api.post<Pedido>("/lojas/pedidos/", dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useAcaoPedido(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      acao,
      dados,
    }: {
      acao: "itens" | "remover-item" | "quantidade" | "enviar" | "cancelar" | "editar";
      dados?: object;
    }) =>
      acao === "editar"
        ? api.patch<Pedido>(`/lojas/pedidos/${id}/`, dados ?? {})
        : api.post<Pedido>(`/lojas/pedidos/${id}/${acao}/`, dados ?? {}),
    onSuccess: (pedido) => {
      queryClient.setQueryData([...CHAVE, "detalhe", id], pedido);
      void queryClient.invalidateQueries({ queryKey: CHAVE });
    },
  });
}

/** `personalizados`: só os de referência B2C com Personalização (personalizados e camisas bordadas). */
export function useProdutosPedido(busca: string, personalizados = false) {
  const params = new URLSearchParams({ busca, ...(personalizados ? { personalizados: "1" } : {}) });
  return useQuery({
    queryKey: [...CHAVE, "produtos", params.toString()],
    queryFn: ({ signal }) => api.get<ProdutoBusca[]>(`/lojas/produtos/?${params}`, { sinal: signal }),
    enabled: busca.trim().length >= 2,
  });
}
