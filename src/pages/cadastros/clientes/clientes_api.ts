import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

import type { Pagina } from "../produtos/produtos_api";

/** Espelha apps/cadastros/api/views_clientes.py (clientes e fornecedores). */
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

/** Clientes e fornecedores usam as mesmas telas: muda só o endereço e os textos. */
export type TipoParceiro = "clientes" | "fornecedores";

export const PARCEIRO = {
  clientes: {
    tipos: "/cadastros/tipos-cliente/",
    lista: "/cadastros/clientes/",
    singular: "cliente",
    plural: "clientes",
    Plural: "Clientes",
    abaTipos: "Tipos de cliente",
    exemplos: "Consumidor final, Pessoa física, Privados - LP/LR…",
  },
  fornecedores: {
    tipos: "/cadastros/tipos-fornecedor/",
    lista: "/cadastros/fornecedores/",
    singular: "fornecedor",
    plural: "fornecedores",
    Plural: "Fornecedores",
    abaTipos: "Tipos de fornecedor",
    exemplos: "tecidos, aviamentos, serviços…",
  },
} as const;

const chave = (tipo: TipoParceiro) => ["cadastros", tipo] as const;

export function useTiposCliente(tipo: TipoParceiro = "clientes") {
  return useQuery({
    queryKey: [...chave(tipo), "tipos"],
    queryFn: ({ signal }) => api.get<TipoCliente[]>(PARCEIRO[tipo].tipos, { sinal: signal }),
  });
}

export function useSalvarTiposCliente(tipo: TipoParceiro = "clientes") {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (trazer: Record<number, boolean>) =>
      api.post<TipoCliente[]>(`${PARCEIRO[tipo].tipos}salvar/`, { trazer }),
    onSuccess: (tipos) => queryClient.setQueryData([...chave(tipo), "tipos"], tipos),
  });
}

export function useAtualizarTiposCliente(tipo: TipoParceiro = "clientes") {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<TipoCliente[]>(`${PARCEIRO[tipo].tipos}atualizar/`, {}),
    onSuccess: (tipos) => queryClient.setQueryData([...chave(tipo), "tipos"], tipos),
  });
}

export interface FiltrosClientes {
  busca: string;
  grupo: string;
  status: "ativos" | "inativos" | "todos";
  pagina: number;
}

export function useClientes(filtros: FiltrosClientes, tipo: TipoParceiro = "clientes") {
  const params = new URLSearchParams({ status: filtros.status, page: String(filtros.pagina) });
  if (filtros.busca.trim()) params.set("busca", filtros.busca.trim());
  if (filtros.grupo) params.set("grupo", filtros.grupo);
  return useQuery({
    queryKey: [...chave(tipo), "lista", params.toString()],
    queryFn: ({ signal }) =>
      api.get<Pagina<Cliente> & { ultima_sincronizacao: UltimaSincronizacao | null }>(
        `${PARCEIRO[tipo].lista}?${params}`,
        {
          sinal: signal,
        },
      ),
    placeholderData: keepPreviousData,
  });
}

export function useSincronizarClientes(tipo: TipoParceiro = "clientes") {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<{ detail: string }>(`${PARCEIRO[tipo].lista}sincronizar/`, {}),
    onSuccess: () => setTimeout(() => void queryClient.invalidateQueries({ queryKey: chave(tipo) }), 5000),
  });
}
