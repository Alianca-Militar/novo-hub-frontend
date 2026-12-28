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
    quantidade: number;
    reservada: number;
    pendente_producao: number;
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

export function useMarcarCamisa() {
  const atualiza = useAtualizaBordado();
  return useMutation({
    mutationFn: ({ camisa, bordada }: { camisa: number; bordada: boolean }) =>
      api.post<DetalheBordado>(`/lojas/bordados/camisas/${camisa}/`, { bordada }),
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

/** Agrupa as camisas pela camisa base (SKU), como a lista da sala de bordado. */
export function porBase(camisas: Camisa[]) {
  const grupos = new Map<number, Camisa[]>();
  for (const c of camisas) grupos.set(c.produto_base.id, [...(grupos.get(c.produto_base.id) ?? []), c]);
  return [...grupos.values()];
}
