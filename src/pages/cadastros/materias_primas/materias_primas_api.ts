import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { api } from "@/api";

import type { Pagina } from "../produtos/produtos_api";

/** Espelha o MateriaPrimaSerializer do backend (apps/cadastros/api/serializers_produtos.py). */
export interface MateriaPrima {
  id: number;
  codigo: string;
  descricao: string;
  unidade: string;
  /** Preço da última nota de entrada no SAP ("9.0675"); null = sem compra registrada. */
  preco_compra: string | null;
  /** Data da última compra (AAAA-MM-DD). */
  compra_em: string | null;
  fornecedor_codigo: string;
  fornecedor_nome: string;
  grupo_sap_codigo: number | null;
  grupo_sap: string;
  ativo: boolean;
}

export interface FiltrosMateriasPrimas {
  busca: string;
  grupo_sap: string;
  status: "ativos" | "inativos" | "";
  pagina: number;
}

export const POR_PAGINA = 100;

export function useMateriasPrimas(filtros: FiltrosMateriasPrimas) {
  const params = new URLSearchParams();
  if (filtros.busca.trim()) params.set("busca", filtros.busca.trim());
  if (filtros.grupo_sap) params.set("grupo_sap", filtros.grupo_sap);
  if (filtros.status) params.set("status", filtros.status);
  if (filtros.pagina > 1) params.set("page", String(filtros.pagina));
  const query = params.toString() ? `?${params}` : "";

  return useQuery({
    queryKey: ["cadastros", "produtos", "materias-primas", query],
    queryFn: ({ signal }) =>
      api.get<Pagina<MateriaPrima>>(`/cadastros/materias-primas/${query}`, { sinal: signal }),
    placeholderData: keepPreviousData,
  });
}
