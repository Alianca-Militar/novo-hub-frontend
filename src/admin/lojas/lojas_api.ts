import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

/** Espelha o LojaSerializer do backend (apps/lojas/api/views.py). */
export interface Loja {
  id: number;
  sigla: string | null;
  /** Nome fantasia. */
  nome: string;
  razao_social: string;
  cnpj: string;
  inscricao_estadual: string;
  email: string;
  cep: string;
  endereco: string;
  uf: string;
  cidade: string;
  matriz: boolean;
  ativa: boolean;
  /** Código do parceiro (cliente) da loja no SAP: o destinatário da nota. */
  sap_codigo: string;
  sap_nome: string;
  /** ID da empresa no nfecloud (os XMLs das notas de entrada). */
  nfecloud_id: string;
  usuarios_n: number;
}

export interface ParceiroSap {
  codigo: string;
  nome: string;
  documento: string;
}

export type DadosLoja = Omit<Loja, "id" | "usuarios_n" | "sigla"> & { sigla: string };

export const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(
  " ",
);

const CHAVE = ["admin", "lojas"] as const;

export function useLojasAdmin(habilitado = true) {
  return useQuery({
    queryKey: CHAVE,
    queryFn: ({ signal }) => api.get<Loja[]>("/lojas/lojas/", { sinal: signal }),
    enabled: habilitado,
  });
}

export function useSalvarLoja(id?: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: DadosLoja) =>
      id ? api.patch<Loja>(`/lojas/lojas/${id}/`, dados) : api.post<Loja>("/lojas/lojas/", dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useParceirosSap(busca: string) {
  return useQuery({
    queryKey: [...CHAVE, "sap", busca],
    queryFn: ({ signal }) =>
      api.get<ParceiroSap[]>(`/lojas/lojas/parceiros-sap/?${new URLSearchParams({ busca })}`, {
        sinal: signal,
      }),
    enabled: busca.trim().length >= 2,
    retry: false,
  });
}

/** Municípios da UF (Cadastros › municípios do IBGE). Vazio = ainda não carregados: a cidade vira texto livre. */
export function useMunicipios(uf: string) {
  return useQuery({
    queryKey: ["municipios", uf],
    queryFn: ({ signal }) => api.get<string[]>(`/cadastros/municipios/?uf=${uf}`, { sinal: signal }),
    enabled: uf.length === 2,
    staleTime: Infinity,
  });
}

/** 11222333000181 → 11.222.333/0001-81 enquanto digita. */
export function mascaraCnpj(valor: string) {
  const d = valor.replace(/\D/g, "").slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}

export function mascaraCep(valor: string) {
  const d = valor.replace(/\D/g, "").slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

/** Acha a empresa no nfecloud pelo CNPJ da loja (só leitura). */
export function buscarNoNfecloud(cnpj: string) {
  return api.get<{ id: string; razao_social: string }>(
    `/lojas/lojas/nfecloud/?${new URLSearchParams({ cnpj })}`,
  );
}
