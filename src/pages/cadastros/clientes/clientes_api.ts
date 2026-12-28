import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

import type { Pagina } from "../produtos/produtos_api";

/** Espelha apps/cadastros/api/views_clientes.py. */
export interface TipoCliente {
  codigo: number;
  nome: string;
  trazer: boolean;
  clientes: number;
}

export interface Cliente {
  id: number;
  sap_codigo: string;
  nome: string;
  nome_fantasia: string;
  grupo: number | null;
  grupo_nome: string;
  documento: string;
  telefone: string;
  email: string;
  cidade: string;
  uf: string;
  ativo: boolean;
  atualizado_sap: string | null;
}

export interface UltimaSincronizacao {
  inicio: string;
  situacao: "rodando" | "ok" | "erro";
  erro: string;
  novos: number;
  alterados: number;
  desativados: number;
}

const CHAVE = ["cadastros", "clientes"] as const;

export function useTiposCliente() {
  return useQuery({
    queryKey: [...CHAVE, "tipos"],
    queryFn: ({ signal }) => api.get<TipoCliente[]>("/cadastros/tipos-cliente/", { sinal: signal }),
  });
}

export function useSalvarTiposCliente() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (trazer: Record<number, boolean>) =>
      api.post<TipoCliente[]>("/cadastros/tipos-cliente/salvar/", { trazer }),
    onSuccess: (tipos) => queryClient.setQueryData([...CHAVE, "tipos"], tipos),
  });
}

export function useAtualizarTiposCliente() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<TipoCliente[]>("/cadastros/tipos-cliente/atualizar/", {}),
    onSuccess: (tipos) => queryClient.setQueryData([...CHAVE, "tipos"], tipos),
  });
}

export interface FiltrosClientes {
  busca: string;
  grupo: string;
  status: "ativos" | "inativos" | "todos";
  pagina: number;
}

export function useClientes(filtros: FiltrosClientes) {
  const params = new URLSearchParams({ status: filtros.status, page: String(filtros.pagina) });
  if (filtros.busca.trim()) params.set("busca", filtros.busca.trim());
  if (filtros.grupo) params.set("grupo", filtros.grupo);
  return useQuery({
    queryKey: [...CHAVE, "lista", params.toString()],
    queryFn: ({ signal }) =>
      api.get<Pagina<Cliente> & { ultima_sincronizacao: UltimaSincronizacao | null }>(
        `/cadastros/clientes/?${params}`,
        {
          sinal: signal,
        },
      ),
    placeholderData: keepPreviousData,
  });
}

export function useSincronizarClientes() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<{ detail: string }>("/cadastros/clientes/sincronizar/", {}),
    onSuccess: () => setTimeout(() => void queryClient.invalidateQueries({ queryKey: CHAVE }), 5000),
  });
}
