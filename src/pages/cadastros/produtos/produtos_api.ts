import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

/** Espelha o ProdutoSerializer do backend (apps/cadastros/api/serializers_produtos.py). */
export interface Produto {
  id: number;
  /** Código do item no SAP (ItemCode). */
  codigo: string;
  descricao: string;
  ean: string;
  ncm: string;
  grupo_sap_codigo: number | null;
  grupo_sap: string;
  unidade: string;
  /** Preço da tabela principal do SAP (lista 1); null = sem preço. */
  preco: string | null;
  /** Custo é do HUB (não vem do SAP). */
  custo: string | null;
  /** Ativo no SAP. */
  ativo: boolean;
  atualizado_sap: string | null;
  referencia: number | null;
  referencia_codigo: string | null;
  cor: string | null;
  tamanho: string | null;
  /** Descartado (não vai ser usado): sai da lista a vincular. */
  descartado_em: string | null;
  descartado_por: string | null;
  motivo_descarte: string;
}

export interface Pagina<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

/** Grupo de itens do SAP (Cadastros → Grupos do SAP). */
/** Como o HUB traz os itens de um grupo do SAP ("" = não traz). */
export type TipoGrupo = "" | "produto" | "materia_prima";

export const TIPOS_GRUPO: { valor: TipoGrupo; rotulo: string }[] = [
  { valor: "", rotulo: "Não trazer" },
  { valor: "produto", rotulo: "Produto" },
  { valor: "materia_prima", rotulo: "Matéria-prima" },
];

export interface GrupoSap {
  codigo: number;
  nome: string;
  tipo: TipoGrupo;
  /** Itens deste grupo já no HUB. */
  produtos: number;
  /** SKUs ativos ainda sem referência. */
  pendentes: number;
}

export interface Sincronizacao {
  id: number;
  completa: boolean;
  inicio: string;
  fim: string | null;
  situacao: "rodando" | "ok" | "erro";
  situacao_rotulo: string;
  lidos: number;
  novos: number;
  alterados: number;
  desativados: number;
  erro: string;
}

export interface SituacaoSap {
  configurado: boolean;
  em_andamento: boolean;
  ultima: Sincronizacao | null;
  ultima_ok_em: string | null;
}

export interface FiltrosProdutos {
  busca: string;
  grupo_sap: string;
  status: "ativos" | "inativos" | "";
  pagina: number;
}

export const POR_PAGINA = 100;

const CHAVE = ["cadastros", "produtos"] as const;
const CHAVE_SITUACAO = [...CHAVE, "sincronizacao"] as const;

/** Abas de Produtos do SAP: aguardando vínculo, já vinculados e descartados. */
export type AbaProdutos = "pendentes" | "vinculados" | "descartados";

/** SKUs do SAP de uma aba. */
export function useProdutos(aba: AbaProdutos, filtros: FiltrosProdutos) {
  const params = new URLSearchParams({ vinculo: aba });
  if (filtros.busca.trim()) params.set("busca", filtros.busca.trim());
  if (filtros.grupo_sap) params.set("grupo_sap", filtros.grupo_sap);
  if (filtros.status) params.set("status", filtros.status);
  if (filtros.pagina > 1) params.set("page", String(filtros.pagina));

  return useQuery({
    queryKey: [...CHAVE, "lista", params.toString()],
    queryFn: ({ signal }) => api.get<Pagina<Produto>>(`/cadastros/produtos/?${params}`, { sinal: signal }),
    placeholderData: keepPreviousData,
  });
}

const CHAVE_GRUPOS = ["cadastros", "grupos-sap"] as const;

export function useGruposSap() {
  return useQuery({
    queryKey: CHAVE_GRUPOS,
    queryFn: ({ signal }) => api.get<GrupoSap[]>("/cadastros/grupos-sap/", { sinal: signal }),
  });
}

/** Grava os grupos marcados. Grupo novo marcado dispara a sincronização completa no backend. */
export function useSalvarGruposSap() {
  const queryClient = useQueryClient();
  return useMutation({
    /** Só os grupos que mudaram: {código: tipo}. */
    mutationFn: (tipos: Record<number, TipoGrupo>) =>
      api.post<GrupoSap[]>("/cadastros/grupos-sap/salvar/", { tipos }),
    onSuccess: (grupos) => {
      const antes = queryClient.getQueryData<GrupoSap[]>(CHAVE_GRUPOS) ?? [];
      const marcouNovo = grupos.some(
        (g) => g.tipo !== "" && antes.find((a) => a.codigo === g.codigo)?.tipo === "",
      );
      queryClient.setQueryData(CHAVE_GRUPOS, grupos);
      // Grupo novo marcado: o backend já enfileirou a sincronização; a tela de produtos mostra "Sincronizando…".
      if (marcouNovo) {
        queryClient.setQueryData<SituacaoSap>(CHAVE_SITUACAO, (atual) =>
          atual ? { ...atual, em_andamento: true } : atual,
        );
      }
      void queryClient.invalidateQueries({
        queryKey: CHAVE,
        predicate: (q) => q.queryKey[2] !== "sincronizacao",
      });
    },
  });
}

/** Relê agora a lista de grupos no SAP (grupo novo entra desmarcado). */
export function useAtualizarGruposSap() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<GrupoSap[]>("/cadastros/grupos-sap/atualizar/", {}),
    onSuccess: (grupos) => queryClient.setQueryData(CHAVE_GRUPOS, grupos),
  });
}

/** Situação da integração. Enquanto sincroniza, confere de novo a cada 3 s. */
export function useSituacaoSap() {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: CHAVE_SITUACAO,
    queryFn: async ({ signal }) => {
      const anterior = queryClient.getQueryData<SituacaoSap>(CHAVE_SITUACAO);
      const situacao = await api.get<SituacaoSap>("/cadastros/produtos/sincronizacao/", { sinal: signal });
      // Acabou de terminar: recarrega as listas com o que chegou do SAP.
      if (anterior?.em_andamento && !situacao.em_andamento) {
        void queryClient.invalidateQueries({
          queryKey: CHAVE,
          predicate: (q) => q.queryKey[2] !== "sincronizacao",
        });
        void queryClient.invalidateQueries({ queryKey: CHAVE_GRUPOS });
      }
      return situacao;
    },
    refetchInterval: (query) => (query.state.data?.em_andamento ? 3000 : false),
  });
}

export function useSincronizar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<null>("/cadastros/produtos/sincronizar/", {}),
    onSuccess: () => {
      queryClient.setQueryData<SituacaoSap>(CHAVE_SITUACAO, (atual) =>
        atual ? { ...atual, em_andamento: true } : atual,
      );
    },
  });
}

/** Referência nova: o código é o próximo da sequência, gerado pelo backend. */
export type DestinoVinculo =
  | { referencia: number }
  | { nova: { descricao: string } }
  /** Subproduto de um conjunto: código = código da mãe + próxima letra (A, B…). */
  | { subproduto: { mae: number; posicao: Posicao; descricao: string } };

/** Posição do subproduto no conjunto. */
export type Posicao = "cima" | "baixo";

/** Põe os SKUs numa referência existente ou numa nova. Devolve o id da referência. */
export function useVincular() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ produtos, destino }: { produtos: number[]; destino: DestinoVinculo }) =>
      api.post<{ referencia: number }>("/cadastros/produtos/vincular/", { produtos, ...destino }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CHAVE });
      void queryClient.invalidateQueries({ queryKey: ["cadastros", "referencias"] });
    },
  });
}

function useInvalidarProdutos() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: CHAVE });
    void queryClient.invalidateQueries({ queryKey: CHAVE_GRUPOS });
  };
}

/** Tira SKUs da lista a vincular (duplicado, não usado...). */
export function useDescartar() {
  const invalidar = useInvalidarProdutos();
  return useMutation({
    mutationFn: ({ produtos, motivo }: { produtos: number[]; motivo: string }) =>
      api.post<{ descartados: number }>("/cadastros/produtos/descartar/", { produtos, motivo }),
    onSuccess: invalidar,
  });
}

/** Descartados voltam para a aba "Aguardando vínculo". */
export function useRestaurar() {
  const invalidar = useInvalidarProdutos();
  return useMutation({
    mutationFn: (produtos: number[]) =>
      api.post<{ restaurados: number }>("/cadastros/produtos/restaurar/", { produtos }),
    onSuccess: invalidar,
  });
}
