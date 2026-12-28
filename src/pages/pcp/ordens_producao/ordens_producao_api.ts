import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";
import type { Zpl } from "@/components/zebra/zebra";
import type { Pagina } from "@/pages/cadastros/produtos/produtos_api";
import type { Envio } from "@/pages/outsourcing/outsourcing_api";

export type StatusOp = "gerada" | "em_producao" | "produzida" | "finalizada" | "cancelada";
export type DestinoOp = "interno" | "outsourcing";

export const STATUS_OP: { valor: StatusOp; rotulo: string }[] = [
  { valor: "gerada", rotulo: "Gerada" },
  { valor: "em_producao", rotulo: "Em produção" },
  { valor: "produzida", rotulo: "Produzida" },
  { valor: "finalizada", rotulo: "Finalizada" },
  { valor: "cancelada", rotulo: "Cancelada" },
];

export const CLASSE_STATUS_OP: Record<StatusOp, string> = {
  gerada: "neutra",
  em_producao: "destaque",
  produzida: "sucesso",
  finalizada: "sucesso",
  cancelada: "perigo",
};

export const DESTINOS: { valor: DestinoOp; rotulo: string }[] = [
  { valor: "interno", rotulo: "Interno" },
  { valor: "outsourcing", rotulo: "Outsourcing" },
];

/** Espelha o OrdemProducaoSerializer do backend (apps/producao/api/serializers_ops.py). */
export interface OrdemProducao {
  id: number;
  numero: number;
  codigo: string;
  referencia: number;
  referencia_codigo: string;
  referencia_descricao: string;
  /** Um item: descrição do SKU; vários: descrição da referência. */
  produto: string;
  ocs: string[];
  pecas: number;
  status: StatusOp;
  status_rotulo: string;
  destino: DestinoOp;
  destino_rotulo: string;
  /** Etapa onde a OP está agora (ex.: Estoque 1). */
  setor: string | null;
  faccionista: string | null;
  faccionista_id: number | null;
  observacoes: string;
  criada_em: string;
  criada_por: string | null;
  iniciada_em: string | null;
  finalizada_em: string | null;
  /** OP de um subproduto de conjunto: o conjunto e onde estão as irmãs (null: OP comum). */
  conjunto: ConjuntoOp | null;
}

export interface ConjuntoOp {
  codigo: string;
  descricao: string;
  /** OC do conjunto. */
  oc: string;
  posicao: "cima" | "baixo";
  posicao_rotulo: string;
  irmas: {
    id: number;
    codigo: string;
    referencia: string;
    posicao_rotulo: string;
    status_rotulo: string;
    destino_rotulo: string;
    setor: string | null;
  }[];
}

export interface ItemOp {
  id: number;
  codigo: string;
  descricao: string;
  cor: string | null;
  tamanho: string | null;
  quantidade: number;
  /** Soma dos lotes produzidos. */
  produzida: number;
  /** Produção do item fechada (completa ou com falta). */
  encerrada: boolean;
  /** Peças bipadas (EAN) na embalagem. */
  embalada: number;
  oc: string | null;
  /** Pacotes do corte (do item da OC de onde veio). */
  /** `codigo`: gravado na conferência da OC (OC + SKU + pacote), vai no código de barras do pacote. */
  pacotes: { numero: number; total: number; quantidade: number; codigo: string }[];
}

export interface EventoOp {
  id: number;
  tipo: string;
  tipo_rotulo: string;
  ok: boolean;
  mensagem: string;
  usuario: string | null;
  setor: string | null;
  estacao: string | null;
  /** Ex.: "Preparação · saída do pacote 1/2 (P) · 12 min"; nos outros eventos, o tipo. */
  titulo: string;
  criado_em: string;
}

export interface EmbalagemOp {
  desde: string | null;
  fechada_em: string | null;
  fechada_por: string | null;
  observacao: string;
  /** Caixas da OP; sem `liberada_em`: a que está recebendo peças agora. */
  caixas: {
    codigo: string;
    pecas: number;
    liberada_em: string | null;
    /** Entrada no estoque (expedição). */
    recebida_em: string | null;
    devolvida_em: string | null;
  }[];
  perdas: { motivo: string; quantidade: number }[];
}

export interface OrdemProducaoDetalhe extends OrdemProducao {
  itens: ItemOp[];
  embalagem: EmbalagemOp;
  eventos: EventoOp[];
  /** OP de outsourcing: os envios para as facções (sem os cancelados). */
  envios: Envio[];
}

/** OC conferida com os itens que ainda podem ir para uma OP. */
export interface OcDisponivel {
  id: number;
  codigo: string;
  /** Referências da OC ("10000 + 20000"); cada item diz a sua. */
  referencia_codigo: string;
  referencia_descricao: string;
  conferida_em: string;
  /** OC de conjunto: as OPs da parte de cima e da de baixo são geradas juntas. */
  conjunto: { codigo: string; descricao: string } | null;
  itens: ItemDisponivel[];
}

export interface ItemDisponivel {
  id: number;
  referencia: number;
  referencia_codigo: string;
  codigo: string;
  descricao: string;
  cor: string | null;
  tamanho: string | null;
  cortada: number;
  /** Item de OC de conjunto: de que parte é ("" nas OCs comuns). */
  posicao: "cima" | "baixo" | "";
}

export interface FiltrosOps {
  busca: string;
  status: StatusOp | "";
  pagina: number;
}

export const POR_PAGINA = 100;
const CHAVE = ["producao", "ops"] as const;

export function useOps(filtros: FiltrosOps) {
  const params = new URLSearchParams();
  if (filtros.busca.trim()) params.set("busca", filtros.busca.trim());
  if (filtros.status) params.set("status", filtros.status);
  if (filtros.pagina > 1) params.set("page", String(filtros.pagina));
  const query = params.toString() ? `?${params}` : "";
  return useQuery({
    queryKey: [...CHAVE, query],
    queryFn: ({ signal }) => api.get<Pagina<OrdemProducao>>(`/producao/ops/${query}`, { sinal: signal }),
    placeholderData: keepPreviousData,
  });
}

export function useItensDisponiveis() {
  return useQuery({
    queryKey: [...CHAVE, "disponiveis"],
    queryFn: ({ signal }) => api.get<OcDisponivel[]>("/producao/ops/disponiveis/", { sinal: signal }),
  });
}

export function useGerarOp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: { itens: number[]; destino: DestinoOp; observacoes: string }) =>
      api.post<OrdemProducao>("/producao/ops/", dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["producao"] }),
  });
}

/** OC de conjunto: gera as duas OPs irmãs (parte de cima e de baixo), cada uma com o seu destino. */
export function useGerarOpsConjunto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: {
      oc: number;
      destinos: { cima: DestinoOp; baixo: DestinoOp };
      observacoes: string;
    }) => api.post<OrdemProducao[]>("/producao/ops/conjunto/", dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["producao"] }),
  });
}

export function useOp(id: number) {
  return useQuery({
    queryKey: [...CHAVE, "detalhe", id],
    queryFn: ({ signal }) => api.get<OrdemProducaoDetalhe>(`/producao/ops/${id}/`, { sinal: signal }),
  });
}

export function useFaccionistasOp() {
  return useQuery({
    queryKey: [...CHAVE, "faccionistas"],
    queryFn: ({ signal }) =>
      api.get<{ id: number; nome: string }[]>("/producao/ops/faccionistas/", { sinal: signal }),
  });
}

/** Ações da OP que devolvem a OP atualizada. */
function useAcaoOp<T>(caminho: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dados }: { id: number; dados: T }) =>
      api.post<OrdemProducaoDetalhe>(`/producao/ops/${id}/${caminho}/`, dados),
    onSuccess: (op) => {
      queryClient.setQueryData([...CHAVE, "detalhe", op.id], op);
      return queryClient.invalidateQueries({ queryKey: ["producao"] });
    },
  });
}

export const useEditarOp = () =>
  useAcaoOp<{ destino?: DestinoOp; faccionista?: number | null; observacoes?: string }>("editar");

/** Etiquetas mãe da OP em ZPL (uma por parte de cada SKU); `parametros`: ajustes da impressora. */
export function buscarZplMae(id: number, parametros: string) {
  return api.get<Zpl>(`/producao/ops/${id}/etiquetas-mae-zpl/?${parametros}`);
}

/** Etiquetas de EAN da OP em ZPL (uma por peça); `sem_ean`: SKUs sem EAN no cadastro (ficam de fora). */
export function buscarZplEans(id: number, parametros: string) {
  return api.get<Zpl & { sem_ean: string[] }>(`/producao/ops/${id}/eans-zpl/?${parametros}`);
}

export function useCancelarOp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.post<OrdemProducaoDetalhe>(`/producao/ops/${id}/cancelar/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["producao"] }),
  });
}

export function data(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) : "—";
}

export function dataHora(iso: string | null) {
  return iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";
}
