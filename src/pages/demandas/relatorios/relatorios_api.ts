import { useQuery } from "@tanstack/react-query";

import { api } from "@/api";

/** Espelha o NecessidadeView do backend (apps/producao/api/views_relatorios.py e apps/estoque/servicos.py). */
export interface LinhaNecessidade {
  produto: number;
  codigo: string;
  descricao: string;
  referencia: string;
  referencia_id: number;
  subcategoria: string | null;
  cor: string | null;
  tamanho: string | null;
  saldo: number;
  em_producao: number;
  em_faccao: number;
  reservado: number;
  cobertura: number;
  minimo: number;
  /** Peças pendentes de produção nos pedidos das lojas. */
  pedidos_lojas: number;
  /** Pendente por loja: {id da loja: peças}. */
  lojas: Record<string, number>;
  disponivel: number;
  /** A necessidade dividida: para os pedidos das lojas e para repor o estoque mínimo. */
  para_lojas: number;
  repor: number;
  critico: number;
  /** Cobertura abaixo do estoque crítico. */
  critica: boolean;
  necessidade: number;
}

export interface RelatorioNecessidade {
  itens: LinhaNecessidade[];
  lojas: { id: number; nome: string; sigla: string | null }[];
  totais: { skus: number; pecas: number; criticos: number; para_lojas: number; repor: number };
}

export function useNecessidade() {
  return useQuery({
    queryKey: ["producao", "relatorios", "necessidade"],
    queryFn: ({ signal }) =>
      api.get<RelatorioNecessidade>("/producao/relatorios/necessidade/", { sinal: signal }),
  });
}

/** Espelha OpsEmProducaoView (apps/producao/api/views_relatorios.py). */
export interface OpEmProducao {
  id: number;
  codigo: string;
  referencia: string;
  descricao: string;
  skus: { codigo: string; cor: string | null; tamanho: string | null; quantidade: number }[];
  pecas: number;
  falta_entrar: number;
  status: "gerada" | "em_producao" | "produzida";
  status_rotulo: string;
  destino: "interno" | "outsourcing";
  destino_rotulo: string;
  etapa: string | null;
  faccoes: string[];
  pedidos_lojas: number;
  criada_em: string;
}

export interface RelatorioOps {
  ops: OpEmProducao[];
  totais: {
    ops: number;
    pecas: number;
    skus: number;
    geradas: number;
    em_producao: number;
    produzidas: number;
  };
}

export function useOpsEmProducao() {
  return useQuery({
    queryKey: ["producao", "relatorios", "ops-em-producao"],
    queryFn: ({ signal }) =>
      api.get<RelatorioOps>("/producao/relatorios/ops-em-producao/", { sinal: signal }),
  });
}
