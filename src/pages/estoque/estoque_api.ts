import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

/** Espelha apps/estoque/api/views.py do backend. */
export interface ProdutoResumo {
  id: number;
  codigo: string;
  descricao: string;
  ean: string;
  referencia: string | null;
  cor: string | null;
  tamanho: string | null;
}

export type StatusEstoque = "ok" | "atencao" | "critico" | "sem_minimo";

export interface LinhaSaldo extends ProdutoResumo {
  saldo: number;
  reservado: number;
  disponivel: number;
  minimo: number;
  critico: number;
  em_producao: number;
  em_faccao: number;
  cobertura: number;
  status: StatusEstoque;
  status_rotulo: string;
  ultimo_inventario_em: string | null;
  observacoes: string;
}

export interface Movimento {
  id: number;
  criado_em: string;
  produto: ProdutoResumo;
  tipo: "entrada" | "saida" | "ajuste";
  tipo_rotulo: string;
  origem: "expedicao" | "picking" | "ajuste" | "inventario";
  origem_rotulo: string;
  quantidade: number;
  saldo_apos: number;
  observacao: string;
  op: string | null;
  referencia_doc: string | null;
  picking_id: number | null;
  inventario_id: number | null;
  usuario: string | null;
}

export interface DetalheProduto extends LinhaSaldo {
  movimentos: Movimento[];
  reservas: { picking_id: number; picking: string; destino: string; quantidade: number }[];
}

export interface Pagina<T> {
  total: number;
  por_pagina: number;
  resultados: T[];
}

export type EscopoInventario = "tudo" | "categoria" | "subcategoria" | "referencia";

export interface Inventario {
  id: number;
  codigo: string;
  status: "aberto" | "fechado" | "cancelado";
  status_rotulo: string;
  escopo: EscopoInventario;
  escopo_descricao: string;
  observacao: string;
  aberto_por: string | null;
  aberto_em: string;
  fechado_por: string | null;
  fechado_em: string | null;
  zerou_nao_contados: boolean;
  skus_contados: number | null;
}

export interface Contagem {
  produto: ProdutoResumo;
  contado: number;
  saldo_na_contagem: number;
  saldo_atual: number;
  diferenca: number;
  contado_por: string | null;
  contado_em: string;
}

export interface DetalheInventario extends Inventario {
  contagens: Contagem[];
  nao_contados_total?: number;
  nao_contados?: { produto: ProdutoResumo; saldo: number }[];
}

export interface Picking {
  id: number;
  codigo: string;
  status: "aberto" | "concluido" | "cancelado";
  status_rotulo: string;
  destino: string;
  observacao: string;
  criado_por: string | null;
  criado_em: string;
  concluido_por: string | null;
  concluido_em: string | null;
  manual: boolean;
  pecas: number;
  bipadas: number;
  /** Carga dos pedidos de uma loja (null = picking avulso). */
  loja: LojaPicking | null;
  transportadora: string;
  peso: number | string | null;
  volumes: number | null;
  nf_status: "" | "pendente" | "devolvida" | "liberada";
  nf_status_rotulo: string;
  nf_numero: string;
  nf_motivo: string;
  nf_em: string | null;
  nf_por: string | null;
}

export interface LojaPicking {
  id: number;
  sigla: string | null;
  nome: string;
  cnpj: string;
  sap_codigo: string;
}

export type TipoItemPedido = "padrao" | "personalizado" | "bordado";

export interface LinhaPicking {
  id: number;
  produto: ProdutoResumo;
  quantidade: number;
  bipada: number;
  pedido: { id: number; codigo: string } | null;
  tipo: TipoItemPedido | "";
}

export interface DetalhePicking extends Picking {
  itens: { produto: ProdutoResumo; quantidade: number; bipada: number; saldo: number }[];
  pedidos?: string[];
  linhas?: LinhaPicking[];
}

export interface PedidoParaSeparar {
  id: number;
  codigo: string;
  loja: LojaPicking;
  urgente: boolean;
  status_rotulo: string;
  enviado_em: string | null;
  data_limite: string | null;
  pecas: number;
  linhas: { item: number; tipo: TipoItemPedido; produto: ProdutoResumo; quantidade: number }[];
}

export interface DadosExpedicao {
  transportadora: string;
  peso: string;
  volumes: number | null;
}

export interface Filtros {
  categorias: { id: number; nome: string }[];
  subcategorias: { id: number; nome: string; categoria: number; categoria_nome: string }[];
}

const CHAVE = ["estoque"] as const;

function consulta(params: Record<string, string | number | undefined>) {
  const limpos = Object.entries(params).filter(([, v]) => v !== undefined && v !== "");
  return limpos.length ? `?${new URLSearchParams(limpos.map(([k, v]) => [k, String(v)]))}` : "";
}

export const dataHora = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";

export const nomeProduto = (p: ProdutoResumo) => [p.descricao, p.cor, p.tamanho].filter(Boolean).join(" · ");

export const CLASSE_STATUS: Record<StatusEstoque, string> = {
  ok: "sucesso",
  atencao: "destaque",
  critico: "perigo",
  sem_minimo: "neutra",
};

// ---------- Produtos ----------

export interface FiltroProdutos {
  busca?: string;
  status?: string;
  categoria?: string;
  subcategoria?: string;
  com_saldo?: string;
  pagina?: number;
}

export function useProdutosEstoque(filtro: FiltroProdutos) {
  const query = consulta({ ...filtro });
  return useQuery({
    queryKey: [...CHAVE, "produtos", query],
    queryFn: ({ signal }) => api.get<Pagina<LinhaSaldo>>(`/estoque/produtos/${query}`, { sinal: signal }),
    placeholderData: keepPreviousData,
  });
}

export function useProdutoEstoque(id: number) {
  return useQuery({
    queryKey: [...CHAVE, "produto", id],
    queryFn: ({ signal }) => api.get<DetalheProduto>(`/estoque/produtos/${id}/`, { sinal: signal }),
  });
}

export function useSalvarLimites(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: { minimo: number; critico: number; observacoes: string }) =>
      api.patch<DetalheProduto>(`/estoque/produtos/${id}/`, dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useAjustar(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: { contado: number; motivo: string }) =>
      api.post<DetalheProduto>(`/estoque/produtos/${id}/ajustar/`, dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useFiltros() {
  return useQuery({
    queryKey: [...CHAVE, "filtros"],
    queryFn: ({ signal }) => api.get<Filtros>("/estoque/filtros/", { sinal: signal }),
    staleTime: 5 * 60_000,
  });
}

export function useReferenciasEstoque(busca: string) {
  return useQuery({
    queryKey: [...CHAVE, "referencias", busca],
    queryFn: ({ signal }) =>
      api.get<{ id: number; codigo: string; descricao: string }[]>(
        `/estoque/referencias/${consulta({ busca: busca.trim() })}`,
        { sinal: signal },
      ),
    enabled: busca.trim().length > 0,
  });
}

// ---------- Movimentos ----------

export interface FiltroMovimentos {
  produto?: string;
  busca?: string;
  tipo?: string;
  origem?: string;
  de?: string;
  ate?: string;
  pagina?: number;
}

export function useMovimentos(filtro: FiltroMovimentos) {
  const query = consulta({ ...filtro });
  return useQuery({
    queryKey: [...CHAVE, "movimentos", query],
    queryFn: ({ signal }) => api.get<Pagina<Movimento>>(`/estoque/movimentos/${query}`, { sinal: signal }),
    placeholderData: keepPreviousData,
  });
}

// ---------- Inventários ----------

export function useInventarios(status: string) {
  const query = consulta({ status });
  return useQuery({
    queryKey: [...CHAVE, "inventarios", query],
    queryFn: ({ signal }) => api.get<Inventario[]>(`/estoque/inventarios/${query}`, { sinal: signal }),
  });
}

export function useInventario(id: number) {
  return useQuery({
    queryKey: [...CHAVE, "inventario", id],
    queryFn: ({ signal }) => api.get<DetalheInventario>(`/estoque/inventarios/${id}/`, { sinal: signal }),
    // Outras pessoas contando ao mesmo tempo (coletor).
    refetchInterval: 15_000,
  });
}

export function useAbrirInventario() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: {
      escopo: EscopoInventario;
      categoria?: number | null;
      subcategoria?: number | null;
      referencia?: number | null;
      observacao: string;
    }) => api.post<DetalheInventario>("/estoque/inventarios/", dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useAcaoInventario(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      acao,
      dados,
    }: {
      acao: "contar" | "remover_contagem" | "fechar" | "cancelar";
      dados?: object;
    }) => api.post<DetalheInventario>(`/estoque/inventarios/${id}/${acao}/`, dados ?? {}),
    onSuccess: (inventario) => {
      queryClient.setQueryData([...CHAVE, "inventario", id], inventario);
      void queryClient.invalidateQueries({ queryKey: CHAVE });
    },
  });
}

// ---------- Pickings ----------

export function usePickings(status: string, tipo = "") {
  const query = consulta({ status, tipo });
  return useQuery({
    queryKey: [...CHAVE, "pickings", query],
    queryFn: ({ signal }) => api.get<Picking[]>(`/estoque/pickings/${query}`, { sinal: signal }),
  });
}

export function usePicking(id: number) {
  return useQuery({
    queryKey: [...CHAVE, "picking", id],
    queryFn: ({ signal }) => api.get<DetalhePicking>(`/estoque/pickings/${id}/`, { sinal: signal }),
    refetchInterval: 15_000, // a bipagem acontece no coletor
  });
}

export function useCriarPicking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: { destino: string; observacao: string }) =>
      api.post<DetalhePicking>("/estoque/pickings/", dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useAcaoPicking(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      acao,
      dados,
    }: {
      acao: "item" | "zerar_bipagem" | "concluir" | "cancelar" | "tirar_linha" | "reenviar";
      dados?: object;
    }) => api.post<DetalhePicking>(`/estoque/pickings/${id}/${acao}/`, dados ?? {}),
    onSuccess: (picking) => {
      queryClient.setQueryData([...CHAVE, "picking", id], picking);
      void queryClient.invalidateQueries({ queryKey: CHAVE });
    },
  });
}

// ---------- Separação dos pedidos das lojas ----------

export function useFilaSeparacao(loja: string) {
  const query = consulta({ loja });
  return useQuery({
    queryKey: [...CHAVE, "fila", query],
    queryFn: ({ signal }) =>
      api.get<{ lojas: LojaPicking[]; pedidos: PedidoParaSeparar[] }>(`/estoque/pickings/fila/${query}`, {
        sinal: signal,
      }),
  });
}

export function useGerarPicking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (pedidos: number[]) => api.post<DetalhePicking>("/estoque/pickings/gerar/", { pedidos }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CHAVE });
      void queryClient.invalidateQueries({ queryKey: ["lojas"] });
    },
  });
}

export const TIPO_ITEM: Record<TipoItemPedido | "", string> = {
  "": "",
  padrao: "",
  personalizado: "personalizado",
  bordado: "bordado",
};

export const CLASSE_NF = { pendente: "destaque", devolvida: "perigo", liberada: "sucesso" } as const;

// ---------- Sugestões de mínimo (HA-134) ----------

export interface SugestaoMinimo {
  id: number;
  produto: ProdutoResumo;
  status: "pendente" | "aceita" | "recusada" | "substituida";
  status_rotulo: string;
  sem_saida: boolean;
  minimo_atual: number;
  critico_atual: number;
  minimo_sugerido: number | null;
  critico_sugerido: number | null;
  saida_periodo: number;
  periodo_dias: number;
  media_dia: number | string;
  criada_em: string;
  decidida_em: string | null;
  decidida_por: string | null;
  minimo_aplicado: number | null;
  critico_aplicado: number | null;
}

export interface ListaSugestoes {
  sugestoes: SugestaoMinimo[];
  ultimo_calculo: string | null;
  configuracao: {
    periodo_dias: number;
    dias_reposicao: number;
    margem: number;
    diferenca_percentual: number;
    diferenca_pecas: number;
  };
}

export function useSugestoesMinimo(situacao: "pendente" | "decididas") {
  return useQuery({
    queryKey: [...CHAVE, "sugestoes-minimo", situacao],
    queryFn: ({ signal }) =>
      api.get<ListaSugestoes>(`/estoque/sugestoes-minimo/?situacao=${situacao}`, { sinal: signal }),
  });
}

export function useAcaoSugestao() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ caminho, dados }: { caminho: string; dados?: object }) =>
      api.post<unknown>(`/estoque/sugestoes-minimo/${caminho}`, dados ?? {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}
