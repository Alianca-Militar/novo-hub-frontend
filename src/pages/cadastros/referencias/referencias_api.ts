import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

import type { Pagina, Posicao, Produto } from "../produtos/produtos_api";

export type Genero = "" | "masculino" | "feminino" | "unissex" | "infantil";

/** Linha da lista (ReferenciaListaSerializer). */
export interface ReferenciaResumo {
  id: number;
  codigo: string;
  descricao: string;
  /** Subproduto: id e código da referência do conjunto (mãe). */
  mae: number | null;
  mae_codigo: string | null;
  posicao: Posicao | "";
  posicao_rotulo: string;
  /** Quantos subprodutos tem (> 0: é a referência de um conjunto). */
  subprodutos: number;
  /** Link temporário da foto (vazio = sem foto). */
  foto_url: string;
  grupo: string | null;
  categoria: string | null;
  subcategoria: string | null;
  tipo_corporacao: string | null;
  corporacao: string | null;
  genero: Genero;
  genero_rotulo: string;
  ativo: boolean;
  /** Vendida no B2B (uso futuro no Comercial). */
  b2b: boolean;
  /** Vendida no B2C (uso futuro no Comercial). */
  b2c: boolean;
  /** Aceita personalização (usado no pedido do Comercial). */
  personalizacao: boolean;
  total_skus: number;
  /** SKUs ainda sem cor ou tamanho. */
  sem_grade: number;
  cores: number;
  tamanhos: number;
  atualizado_em: string;
}

/** Referência completa, com os SKUs (ReferenciaSerializer). */
export interface Referencia {
  id: number;
  /** Sequencial (10000, 10001...); não muda depois de criado. */
  codigo: string;
  descricao: string;
  /** Link temporário da foto (vazio = sem foto). */
  foto_url: string;
  grupo: string;
  categoria: string;
  subcategoria: string;
  tipo_corporacao: string;
  corporacao: string;
  genero: Genero;
  genero_rotulo: string;
  /** Até 25 letras: vai na etiqueta das partes do corte. */
  descricao_resumida: string;
  observacoes: string;
  ativo: boolean;
  /** Vendida no B2B (uso futuro no Comercial). */
  b2b: boolean;
  /** Vendida no B2C (uso futuro no Comercial). */
  b2c: boolean;
  /** Aceita personalização (usado no pedido do Comercial). */
  personalizacao: boolean;
  produtos: Produto[];
  /** Conjunto a que a referência pertence (null: referência comum). */
  conjunto: Conjunto | null;
  criado_em: string;
  atualizado_em: string;
}

export interface RefConjunto {
  id: number;
  codigo: string;
  descricao: string;
  posicao: Posicao | "";
  posicao_rotulo: string;
  letra: string;
}

export interface SkuConjunto {
  id: number;
  codigo: string;
  cor: string | null;
  tamanho: string | null;
}

/** Conjunto: a mãe, os subprodutos e (só na mãe) de que SKUs é feito cada SKU do conjunto. */
export interface Conjunto {
  mae: RefConjunto;
  subprodutos: RefConjunto[];
  composicao: {
    linhas: { conjunto: SkuConjunto; cima: SkuConjunto | null; baixo: SkuConjunto | null; manual: boolean }[];
    opcoes_cima: SkuConjunto[];
    opcoes_baixo: SkuConjunto[];
  } | null;
}

export interface ItemGrade {
  id: number;
  cor: string;
  tamanho: string;
  /** "35.90"; null = sem custo. */
  custo: string | null;
}

export type DadosReferencia = Pick<
  Referencia,
  | "descricao"
  | "grupo"
  | "categoria"
  | "subcategoria"
  | "tipo_corporacao"
  | "corporacao"
  | "genero"
  | "descricao_resumida"
  | "observacoes"
  | "ativo"
  | "b2b"
  | "b2c"
  | "personalizacao"
> & { produtos?: ItemGrade[] };

export interface OpcoesProduto {
  cores: string[];
  /** Já na ordem da grade (numéricos, depois PP, P, M, G…). */
  tamanhos: string[];
  grupos: string[];
  categorias: { nome: string; subcategorias: string[] }[];
  tipos_corporacao: { nome: string; corporacoes: string[] }[];
  generos: { valor: Exclude<Genero, "">; rotulo: string }[];
}

export interface FiltrosReferencias {
  busca: string;
  status: "ativos" | "inativos" | "";
  /** Só as que têm SKU sem cor ou tamanho. */
  pendentes: boolean;
  pagina: number;
}

export const POR_PAGINA = 100;

const CHAVE = ["cadastros", "referencias"] as const;

export function useReferencias(filtros: FiltrosReferencias) {
  const params = new URLSearchParams();
  if (filtros.busca.trim()) params.set("busca", filtros.busca.trim());
  if (filtros.status) params.set("status", filtros.status);
  if (filtros.pendentes) params.set("pendentes", "1");
  if (filtros.pagina > 1) params.set("page", String(filtros.pagina));
  const query = params.toString() ? `?${params}` : "";

  return useQuery({
    queryKey: [...CHAVE, "lista", query],
    queryFn: ({ signal }) =>
      api.get<Pagina<ReferenciaResumo>>(`/cadastros/referencias/${query}`, { sinal: signal }),
    placeholderData: keepPreviousData,
  });
}

export function useReferencia(id: number) {
  return useQuery({
    queryKey: [...CHAVE, id],
    queryFn: ({ signal }) => api.get<Referencia>(`/cadastros/referencias/${id}/`, { sinal: signal }),
  });
}

export function useOpcoesProduto() {
  return useQuery({
    queryKey: [...CHAVE, "opcoes"],
    queryFn: ({ signal }) => api.get<OpcoesProduto>("/cadastros/referencias/opcoes/", { sinal: signal }),
  });
}

/** Código que a próxima referência nova vai receber. */
export function useProximoCodigo() {
  return useQuery({
    queryKey: [...CHAVE, "proximo-codigo"],
    queryFn: ({ signal }) =>
      api.get<{ codigo: string }>("/cadastros/referencias/proximo-codigo/", { sinal: signal }),
    staleTime: 0,
  });
}

export function useSalvarReferencia(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: Partial<DadosReferencia>) =>
      api.patch<Referencia>(`/cadastros/referencias/${id}/`, dados),
    onSuccess: (referencia) => {
      queryClient.setQueryData([...CHAVE, id], referencia);
      void queryClient.invalidateQueries({ queryKey: [...CHAVE, "lista"] });
      void queryClient.invalidateQueries({ queryKey: [...CHAVE, "opcoes"] });
    },
  });
}

/** Troca a foto (multipart, campo "arquivo"); o backend reduz e guarda no R2. */
export function useEnviarFoto(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (arquivo: File) => {
      const corpo = new FormData();
      corpo.append("arquivo", arquivo);
      return api.post<Referencia>(`/cadastros/referencias/${id}/foto/`, corpo);
    },
    onSuccess: (referencia) => {
      queryClient.setQueryData([...CHAVE, id], referencia);
      void queryClient.invalidateQueries({ queryKey: [...CHAVE, "lista"] });
    },
  });
}

export function useRemoverFoto(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.delete<Referencia>(`/cadastros/referencias/${id}/foto/`),
    onSuccess: (referencia) => {
      queryClient.setQueryData([...CHAVE, id], referencia);
      void queryClient.invalidateQueries({ queryKey: [...CHAVE, "lista"] });
    },
  });
}

/** Devolve SKUs para a lista de produtos sem referência. */
export function useDesvincular(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (produtos: number[]) =>
      api.post<Referencia>(`/cadastros/referencias/${id}/desvincular/`, { produtos }),
    onSuccess: (referencia) => {
      queryClient.setQueryData([...CHAVE, id], referencia);
      void queryClient.invalidateQueries({ queryKey: [...CHAVE, "lista"] });
      void queryClient.invalidateQueries({ queryKey: ["cadastros", "produtos"] });
    },
  });
}

/** Escolhe na mão os SKUs de um SKU do conjunto (cima e baixo nulos: volta para a regra automática). */
export function useComposicao(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: { produto: number; cima: number | null; baixo: number | null }) =>
      api.post<Referencia>(`/cadastros/referencias/${id}/composicao/`, dados),
    onSuccess: (referencia) => queryClient.setQueryData([...CHAVE, id], referencia),
  });
}
