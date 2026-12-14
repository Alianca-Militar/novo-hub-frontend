import { errosDosCampos, mensagemDeErro } from "@/shared";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

import type { Pagina } from "../produtos/produtos_api";

export type StatusFicha = "rascunho" | "pendente" | "aprovada";

export const STATUS_FICHA: { valor: StatusFicha; rotulo: string }[] = [
  { valor: "rascunho", rotulo: "Rascunho" },
  { valor: "pendente", rotulo: "Pendente de aprovação" },
  { valor: "aprovada", rotulo: "Aprovada" },
];

/** Classe da etiqueta de cada status. */
export const CLASSE_STATUS: Record<StatusFicha, string> = {
  rascunho: "neutra",
  pendente: "destaque",
  aprovada: "sucesso",
};

/** Espelha o FichaListaSerializer do backend (apps/cadastros/api/serializers_fichas.py). */
export interface FichaResumo {
  id: number;
  referencia: number;
  codigo: string;
  descricao: string;
  status: StatusFicha;
  status_rotulo: string;
  revisao: number;
  revisao_em: string;
  atualizado_em: string;
}

/** Dados do produto, só leitura: vêm da referência (alterar lá). */
export interface ReferenciaDaFicha {
  id: number;
  codigo: string;
  descricao: string;
  genero: string;
  grupo: string;
  categoria: string;
  subcategoria: string;
  tipo_corporacao: string;
  corporacao: string;
  cores: string[];
  tamanhos: string[];
  foto_url: string;
}

export interface Consumo {
  id: number;
  materia_prima: number;
  codigo: string;
  descricao: string;
  unidade: string;
  /** Preço da última compra no SAP; null = sem preço. */
  preco_compra: string | null;
  quantidade: string;
  /** quantidade × preço; null = sem preço. */
  total: string | null;
}

export interface Processo {
  id: number;
  ordem: number;
  /** Roupa a que o processo pertence (AGASALHO, CALÇA, SHORT...). */
  peca: string;
  descricao: string;
  maquina: number | null;
  maquina_nome: string | null;
  setor: number | null;
  setor_nome: string | null;
  /** O "X" da cronoanálise: quantas vezes o processo é feito na peça. */
  repeticao: number;
  /** Ciclos cronometrados em segundos (null = não medido). */
  ciclos: (number | null)[];
  /** Tempo padrão (min) informado quando não há cronoanálise. */
  tempo_informado: string | null;
  // Contas do backend (min / R$); null = falta dado.
  cronometrado: boolean;
  tempo_medio: string | null;
  tempo_padrao: string | null;
  tempo_total: string | null;
  producao_hora: string | null;
  producao_dia: string | null;
  custo_unitario: string | null;
  custo_total: string | null;
}

export interface ParteDaFicha {
  id: number;
  parte: number;
  parte_nome: string;
  quantidade: number;
}

/** Os valores em R$ (e hora-homem/margem) vêm null para quem não pode ver custos. */
export interface TotaisFicha {
  materias_primas: string | null;
  materias_sem_preco: number | null;
  tempo_total: string;
  processos_sem_tempo: number;
  /** null = hora-homem não cadastrada. */
  processos: string | null;
  custo: string | null;
  preco_sugerido: string | null;
  valor_hora_homem: string | null;
  margem: string | null;
  partes: number;
  pecas_por_unidade: number;
}

/** Espelha o FichaSerializer do backend. */
export interface Ficha {
  id: number;
  status: StatusFicha;
  status_rotulo: string;
  revisao: number;
  revisao_em: string;
  /** Só em rascunho dá para alterar. */
  editavel: boolean;
  composicao: string;
  descricao: string;
  observacoes: string;
  ritmo: string;
  tolerancia: string;
  cronoanalise_em: string | null;
  cronoanalise_operadora: string;
  aprovada_em: string | null;
  aprovada_por: string | null;
  criado_em: string;
  atualizado_em: string;
  referencia: ReferenciaDaFicha;
  etiqueta_url: string;
  desenho_url: string;
  fluxo: { setor: number; nome: string }[];
  consumos: Consumo[];
  processos: Processo[];
  /** Processo mais lento (maior tempo total). */
  gargalo: number | null;
  partes: ParteDaFicha[];
  totais: TotaisFicha;
  /** Pode ver custos (módulo Custos)? Sem isso, preços e custos vêm null. */
  ve_custos: boolean;
  /** Ficha de um conjunto ou de um subproduto: as fichas do conjunto, uma aba para cada. */
  conjunto: {
    /** Esta é a ficha do conjunto (sem partes do corte nem roteiro). */
    e_conjunto: boolean;
    abas: {
      referencia: number;
      codigo: string;
      rotulo: string;
      ficha: number | null;
      status: StatusFicha | null;
      status_rotulo: string;
    }[];
  } | null;
}

export type DadosFicha = Pick<
  Ficha,
  | "composicao"
  | "descricao"
  | "observacoes"
  | "ritmo"
  | "tolerancia"
  | "cronoanalise_em"
  | "cronoanalise_operadora"
>;

export type DadosConsumo = { materia_prima: number; quantidade: string };
export type DadosProcesso = Pick<
  Processo,
  "peca" | "descricao" | "maquina" | "setor" | "repeticao" | "ciclos" | "tempo_informado"
>;
export type DadosParte = { parte: number; quantidade: number };

export interface FiltrosFichas {
  busca: string;
  status: "" | StatusFicha;
  pagina: number;
}

export interface ParametrosFabrica {
  /** R$ por hora; null = ainda não cadastrado. */
  valor_hora_homem: string | null;
  /** Margem da fábrica em % (preço sugerido = custo × (1 + margem/100)). */
  margem: string;
  atualizado_em: string;
}

export const POR_PAGINA = 100;
const CHAVE = ["cadastros", "fichas"] as const;

export function useFichas(filtros: FiltrosFichas) {
  const params = new URLSearchParams();
  if (filtros.busca.trim()) params.set("busca", filtros.busca.trim());
  if (filtros.status) params.set("status", filtros.status);
  if (filtros.pagina > 1) params.set("page", String(filtros.pagina));
  const query = params.toString() ? `?${params}` : "";
  return useQuery({
    queryKey: [...CHAVE, query],
    queryFn: ({ signal }) => api.get<Pagina<FichaResumo>>(`/cadastros/fichas/${query}`, { sinal: signal }),
    placeholderData: keepPreviousData,
  });
}

export function useReferenciasSemFicha(busca: string, ativa: boolean) {
  const query = busca.trim() ? `?${new URLSearchParams({ busca: busca.trim() })}` : "";
  return useQuery({
    queryKey: [...CHAVE, "sem-ficha", query],
    queryFn: ({ signal }) =>
      api.get<{ id: number; codigo: string; descricao: string }[]>(
        `/cadastros/fichas/referencias-sem-ficha/${query}`,
        { sinal: signal },
      ),
    enabled: ativa,
    placeholderData: keepPreviousData,
  });
}

export function useCriarFicha() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (referencia: number) => api.post<Ficha>("/cadastros/fichas/", { referencia }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

/** Copia a ficha para uma referência sem ficha (a cópia nasce em rascunho). */
export function useCopiarFicha(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (referencia: number) => api.post<Ficha>(`/cadastros/fichas/${id}/copiar/`, { referencia }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useFicha(id: number) {
  return useQuery({
    queryKey: [...CHAVE, "detalhe", id],
    queryFn: ({ signal }) => api.get<Ficha>(`/cadastros/fichas/${id}/`, { sinal: signal }),
  });
}

/** Mutação que devolve a ficha inteira: grava a resposta no cache e atualiza a lista. */
function useAcaoFicha<E>(id: number, chamar: (entrada: E) => Promise<Ficha>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: chamar,
    onSuccess: (ficha) => {
      queryClient.setQueryData([...CHAVE, "detalhe", id], ficha);
      void queryClient.invalidateQueries({ queryKey: CHAVE, predicate: (q) => q.queryKey[2] !== "detalhe" });
    },
  });
}

export function useSalvarFicha(id: number) {
  return useAcaoFicha(id, (dados: Partial<DadosFicha>) =>
    api.patch<Ficha>(`/cadastros/fichas/${id}/`, dados),
  );
}

export type AcaoStatus = "enviar" | "aprovar" | "devolver" | "nova-revisao";

export function useStatusFicha(id: number) {
  return useAcaoFicha(id, (acao: AcaoStatus) => api.post<Ficha>(`/cadastros/fichas/${id}/${acao}/`));
}

export function useFluxo(id: number) {
  return useAcaoFicha(id, (setores: number[]) =>
    api.put<Ficha>(`/cadastros/fichas/${id}/fluxo/`, { setores }),
  );
}

/** Erro ao gravar uma linha da grade do roteiro: diz qual linha (1, 2...) e o motivo. */
export class ErroLinha extends Error {
  constructor(linha: number, motivo: string) {
    super(`Linha ${linha}: ${motivo}`);
  }
}

/** A grade do roteiro como está na tela: linhas na ordem, as tiradas e o cabeçalho da cronoanálise. */
export interface Roteiro {
  /** null = cabeçalho não mudou. */
  cabecalho: Partial<DadosFicha> | null;
  linhas: { id?: number; dados: Omit<DadosProcesso, "setor">; alterada: boolean }[];
  removidas: number[];
  /** Ids dos processos na ordem em que estão no servidor (para saber se precisa reordenar). */
  ordemAtual: number[];
}

/**
 * Grava a grade do roteiro de uma vez: cabeçalho, linhas tiradas, alteradas e novas, e a ordem. Vai linha a
 * linha; se uma falhar, as anteriores já ficaram gravadas e `aoGravar`/`aoTirar` avisam a tela (para não
 * criar de novo ao tentar outra vez). No fim devolve a ficha atualizada.
 */
export function useSalvarRoteiro(fichaId: number) {
  const queryClient = useQueryClient();
  const detalhe = [...CHAVE, "detalhe", fichaId];
  return useMutation({
    mutationFn: async ({
      roteiro,
      aoGravar,
      aoTirar,
    }: {
      roteiro: Roteiro;
      aoGravar: (indice: number, id: number) => void;
      aoTirar: (id: number) => void;
    }) => {
      if (roteiro.cabecalho) await api.patch<Ficha>(`/cadastros/fichas/${fichaId}/`, roteiro.cabecalho);
      for (const id of roteiro.removidas) {
        await api.delete<void>(`/cadastros/fichas-processos/${id}/`);
        aoTirar(id);
      }
      const ids: number[] = [];
      for (const [indice, linha] of roteiro.linhas.entries()) {
        try {
          if (linha.id === undefined) {
            const novo = await api.post<Processo>("/cadastros/fichas-processos/", {
              ...linha.dados,
              ficha: fichaId,
            });
            aoGravar(indice, novo.id);
            ids.push(novo.id);
          } else {
            if (linha.alterada)
              await api.patch<Processo>(`/cadastros/fichas-processos/${linha.id}/`, linha.dados);
            ids.push(linha.id);
          }
        } catch (erro) {
          const motivo = Object.values(errosDosCampos(erro))[0] ?? mensagemDeErro(erro);
          throw new ErroLinha(indice + 1, motivo);
        }
      }
      // Linhas novas entram no fim no servidor: reordena só se a ordem da tela for outra.
      const servidor = [
        ...roteiro.ordemAtual.filter((id) => ids.includes(id)),
        ...ids.filter((id) => !roteiro.ordemAtual.includes(id)),
      ];
      if (ids.join() !== servidor.join()) {
        await api.post<Ficha>(`/cadastros/fichas/${fichaId}/ordenar-processos/`, { processos: ids });
      }
      return api.get<Ficha>(`/cadastros/fichas/${fichaId}/`);
    },
    onSuccess: (ficha) => {
      queryClient.setQueryData(detalhe, ficha);
      void queryClient.invalidateQueries({ queryKey: CHAVE, predicate: (q) => q.queryKey[2] !== "detalhe" });
    },
    // Parte pode ter sido gravada: recarrega as contas (a grade da tela continua como está).
    onError: () => queryClient.invalidateQueries({ queryKey: detalhe }),
  });
}

export type ImagemFicha = "etiqueta" | "desenho";

export function useImagemFicha(id: number, imagem: ImagemFicha) {
  return useAcaoFicha(id, (arquivo: File | null) => {
    const caminho = `/cadastros/fichas/${id}/${imagem}/`;
    if (!arquivo) return api.delete<Ficha>(caminho);
    const corpo = new FormData();
    corpo.append("arquivo", arquivo);
    return api.post<Ficha>(caminho, corpo);
  });
}

export function useExcluirFicha(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.delete<void>(`/cadastros/fichas/${id}/`),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: [...CHAVE, "detalhe", id] });
      void queryClient.invalidateQueries({ queryKey: CHAVE });
    },
  });
}

/**
 * Linhas da ficha (matérias-primas, processos, partes): incluir (sem id), alterar (com id) ou tirar.
 * A resposta é só a linha; a ficha é recarregada para refazer as contas.
 */
function useLinha<D>(fichaId: number, recurso: "consumos" | "processos" | "partes") {
  const queryClient = useQueryClient();
  const recarregar = () => queryClient.invalidateQueries({ queryKey: [...CHAVE, "detalhe", fichaId] });
  const salvar = useMutation({
    mutationFn: ({ id, dados }: { id?: number; dados: D }) =>
      id === undefined
        ? api.post<unknown>(`/cadastros/fichas-${recurso}/`, { ...dados, ficha: fichaId })
        : api.patch<unknown>(`/cadastros/fichas-${recurso}/${id}/`, dados),
    onSuccess: recarregar,
  });
  const excluir = useMutation({
    mutationFn: (id: number) => api.delete<void>(`/cadastros/fichas-${recurso}/${id}/`),
    onSuccess: recarregar,
  });
  return { salvar, excluir };
}

export const useConsumos = (fichaId: number) => useLinha<DadosConsumo>(fichaId, "consumos");
export const usePartesDaFicha = (fichaId: number) => useLinha<DadosParte>(fichaId, "partes");

// ---------- Hora-homem e margem (editados na tela de máquinas) ----------

const CHAVE_PARAMETROS = ["cadastros", "parametros-fabrica"] as const;

export function useParametrosFabrica() {
  return useQuery({
    queryKey: CHAVE_PARAMETROS,
    queryFn: ({ signal }) => api.get<ParametrosFabrica>("/cadastros/parametros-fabrica/", { sinal: signal }),
  });
}

export function useSalvarParametros() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: Partial<Pick<ParametrosFabrica, "valor_hora_homem" | "margem">>) =>
      api.patch<ParametrosFabrica>("/cadastros/parametros-fabrica/", dados),
    onSuccess: (parametros) => {
      queryClient.setQueryData(CHAVE_PARAMETROS, parametros);
      // Custos e preço sugerido das fichas mudam junto.
      void queryClient.invalidateQueries({ queryKey: CHAVE });
    },
  });
}

// ---------- Formatação ----------

export function reais(valor: string | null | undefined): string {
  if (valor === null || valor === undefined) return "—";
  return Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** "1.88" → "1,88"; casas fixas. */
export function numero(valor: string | number | null | undefined, casas = 2): string {
  if (valor === null || valor === undefined || valor === "") return "—";
  return Number(valor).toLocaleString("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

/** Quantidade sem zeros sobrando: "1.5000" → "1,5". */
export function quantidade(valor: string): string {
  return Number(valor).toLocaleString("pt-BR", { maximumFractionDigits: 4 });
}

/** "12,5" / "12.5" / "1.250,00" → "12.5"; vazio → "". */
export function paraDecimal(texto: string): string {
  const limpo = texto.trim();
  if (!limpo) return "";
  const normal = limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : limpo;
  return normal;
}

export function data(iso: string | null): string {
  if (!iso) return "—";
  const [ano, mes, dia] = iso.slice(0, 10).split("-");
  return `${dia}/${mes}/${ano}`;
}
