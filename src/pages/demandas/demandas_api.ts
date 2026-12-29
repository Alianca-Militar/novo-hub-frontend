import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

/** Espelha apps/lojas/api/views_demandas.py (Produção › Demandas). */
export interface ProdutoDemanda {
  id: number;
  codigo: string;
  descricao: string;
  referencia: string | null;
  cor: string | null;
  tamanho: string | null;
}

export interface PedidoDemanda {
  id: number;
  codigo: string;
  tipo: "normal" | "personalizado";
  loja: { id: number; nome: string; sigla: string | null };
  status: string;
  status_rotulo: string;
  urgente: boolean;
  data_limite: string | null;
  observacao: string;
  criado_por: string | null;
  enviado_em: string | null;
}

export interface OpVinculada {
  id: number;
  codigo: string;
  status: string;
  falta: number;
}

export interface LinhaDemanda {
  id: string;
  item: number;
  tipo: "padrao" | "personalizado" | "bordado";
  tipo_rotulo: string;
  pedido: PedidoDemanda;
  produto: ProdutoDemanda;
  quantidade: number;
  reservada: number;
  pendente: number;
  observacao: string;
  em_producao: number;
  ops: OpVinculada[];
}

export interface LojaFiltro {
  id: number;
  nome: string;
  sigla: string | null;
}

export interface RespostaDemandas {
  itens: LinhaDemanda[];
  lojas: LojaFiltro[];
  totais: { itens: number; pedidos: number; pendente: number; sem_op: number };
}

export function useDemandas(loja: string, urgente: boolean) {
  return useQuery({
    queryKey: ["demandas", "lojas", loja, urgente],
    queryFn: ({ signal }) => {
      const p = new URLSearchParams();
      if (loja) p.set("loja", loja);
      if (urgente) p.set("urgente", "1");
      return api.get<RespostaDemandas>(`/lojas/demandas/?${p}`, { sinal: signal });
    },
  });
}

// ---------- Bordados ----------

export interface ContagemBordado {
  camisas: number;
  bordadas: number;
  faltando: number;
}

export interface PedidoBordado extends PedidoDemanda, ContagemBordado {
  impresso_em: string | null;
}

export interface Camisa {
  id: number;
  item: number;
  produto_base: ProdutoDemanda;
  texto: string;
  quantidade: number;
  observacao: string;
  bordada: boolean;
  bordada_em: string | null;
  bordada_por: string | null;
}

export interface DetalheBordado extends PedidoBordado {
  impresso_por: string | null;
  itens: {
    id: number;
    tipo: "bordado" | "personalizado";
    /** Personalizado: o produto; bordado: null (o produto é a camisa base de cada camisa). */
    produto: ProdutoDemanda | null;
    observacao: string;
    quantidade: number;
    reservada: number;
    pendente_producao: number;
    feito: boolean;
    feito_em: string | null;
    feito_por: string | null;
    camisas: Camisa[];
  }[];
  aviso?: string | null;
}

export type SituacaoBordado = "abertos" | "concluidos" | "todos";

export function useBordados(loja: string, situacao: SituacaoBordado) {
  return useQuery({
    queryKey: ["demandas", "bordados", loja, situacao],
    queryFn: ({ signal }) => {
      const p = new URLSearchParams({ situacao });
      if (loja) p.set("loja", loja);
      return api.get<{
        pedidos: PedidoBordado[];
        lojas: LojaFiltro[];
        totais: ContagemBordado & { pedidos: number };
      }>(`/lojas/bordados/?${p}`, { sinal: signal });
    },
  });
}

export function useBordado(id: number) {
  return useQuery({
    queryKey: ["demandas", "bordados", "pedido", id],
    queryFn: ({ signal }) => api.get<DetalheBordado>(`/lojas/bordados/${id}/`, { sinal: signal }),
  });
}

function useAtualizaBordado() {
  const cliente = useQueryClient();
  return (dados: DetalheBordado) => {
    cliente.setQueryData(["demandas", "bordados", "pedido", dados.id], dados);
    void cliente.invalidateQueries({ queryKey: ["demandas"] });
  };
}

/** Marca uma linha do bordado como feita: camisa bordada ou item personalizado (é o mesmo trabalho). */
export function useMarcarFeito() {
  const atualiza = useAtualizaBordado();
  return useMutation({
    mutationFn: ({ linha, feito }: { linha: LinhaBordado; feito: boolean }) =>
      linha.personalizado
        ? api.post<DetalheBordado>(`/lojas/bordados/personalizados/${linha.id}/`, { feito })
        : api.post<DetalheBordado>(`/lojas/bordados/camisas/${linha.id}/`, { bordada: feito }),
    onSuccess: atualiza,
  });
}

export function useMarcarImpresso() {
  const atualiza = useAtualizaBordado();
  return useMutation({
    mutationFn: (pedido: number) => api.post<DetalheBordado>(`/lojas/bordados/${pedido}/impresso/`, {}),
    onSuccess: atualiza,
  });
}

export interface GrupoConsolidado {
  produto_base: ProdutoDemanda;
  texto: string;
  personalizado: boolean;
  quantidade: number;
  pedidos: { id: number; codigo: string; loja: string; quantidade: number; urgente: boolean }[];
}

export function useConsolidado() {
  return useQuery({
    queryKey: ["demandas", "bordados", "consolidado"],
    queryFn: ({ signal }) =>
      api.get<{ grupos: GrupoConsolidado[]; totais: { linhas: number; camisas: number; pedidos: number } }>(
        "/lojas/bordados/consolidado/",
        { sinal: signal },
      ),
  });
}

export function dataCurta(iso: string | null) {
  return iso ? new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString("pt-BR") : "—";
}

export function nomeProduto(p: ProdutoDemanda) {
  return [p.descricao, p.cor, p.tamanho].filter(Boolean).join(" · ");
}

/** Uma peça a bordar/personalizar: camisa bordada ou item personalizado, no mesmo formato. */
export interface LinhaBordado {
  chave: string;
  id: number;
  personalizado: boolean;
  produto: ProdutoDemanda;
  texto: string;
  quantidade: number;
  observacao: string;
  feito: boolean;
  feito_em: string | null;
  feito_por: string | null;
}

export function linhasBordado(pedido: DetalheBordado): LinhaBordado[] {
  return pedido.itens.flatMap((i): LinhaBordado[] =>
    i.tipo === "personalizado" && i.produto
      ? [
          {
            chave: `p${i.id}`,
            id: i.id,
            personalizado: true,
            produto: i.produto,
            texto: i.observacao,
            quantidade: i.quantidade,
            observacao: "",
            feito: i.feito,
            feito_em: i.feito_em,
            feito_por: i.feito_por,
          },
        ]
      : i.camisas.map((c) => ({
          chave: `c${c.id}`,
          id: c.id,
          personalizado: false,
          produto: c.produto_base,
          texto: c.texto,
          quantidade: c.quantidade,
          observacao: c.observacao,
          feito: c.bordada,
          feito_em: c.bordada_em,
          feito_por: c.bordada_por,
        })),
  );
}

/** Agrupa pelo produto (camisa base), como a lista da sala de bordado. */
export function porBase<T extends { produto: ProdutoDemanda }>(linhas: T[]) {
  const grupos = new Map<number, T[]>();
  for (const l of linhas) grupos.set(l.produto.id, [...(grupos.get(l.produto.id) ?? []), l]);
  return [...grupos.values()];
}

/** Espelha PedidoDemandaView: o pedido visto pelo PCP. */
export interface ItemPedidoPcp {
  id: number;
  tipo: "padrao" | "personalizado" | "bordado";
  tipo_rotulo: string;
  produto: ProdutoDemanda | null;
  quantidade: number;
  reservada: number;
  pendente_producao: number;
  em_picking: number;
  liberada_nf: number;
  atendida: number;
  falta: number;
  em_producao: number;
  observacao: string;
  camisas: {
    id: number;
    produto_base: ProdutoDemanda;
    texto: string;
    quantidade: number;
    bordada: boolean;
  }[];
}

export interface PedidoPcp extends PedidoDemanda {
  itens: ItemPedidoPcp[];
  historico: { acao: string; descricao: string; usuario: string | null; criado_em: string }[];
  totais: { quantidade: number; atendida: number; falta: number };
}

export function usePedidoPcp(id: number) {
  return useQuery({
    queryKey: ["demandas", "pedido", id],
    queryFn: ({ signal }) => api.get<PedidoPcp>(`/lojas/demandas/pedidos/${id}/`, { sinal: signal }),
  });
}

/** Nome do item do pedido: o produto ou, no bordado, as camisas base. */
export function nomeItem(i: ItemPedidoPcp) {
  if (i.produto) return { codigo: i.produto.codigo, nome: nomeProduto(i.produto) };
  const bases = [...new Map(i.camisas.map((c) => [c.produto_base.id, c.produto_base])).values()];
  return {
    codigo: bases.map((b) => b.codigo).join(", "),
    nome: `Camisas bordadas: ${bases.map(nomeProduto).join(" / ")}`,
  };
}
