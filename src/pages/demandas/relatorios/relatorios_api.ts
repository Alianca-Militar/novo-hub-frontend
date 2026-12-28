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
  critico: number;
  /** Cobertura abaixo do estoque crítico. */
  critica: boolean;
  necessidade: number;
}

export interface RelatorioNecessidade {
  itens: LinhaNecessidade[];
  totais: { skus: number; pecas: number; criticos: number };
}

export function useNecessidade() {
  return useQuery({
    queryKey: ["producao", "relatorios", "necessidade"],
    queryFn: ({ signal }) =>
      api.get<RelatorioNecessidade>("/producao/relatorios/necessidade/", { sinal: signal }),
  });
}
