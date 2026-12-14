import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";
import type { Zpl } from "@/components/zebra/zebra";
import type { Pagina } from "@/pages/cadastros/produtos/produtos_api";

export type StatusOc = "aberta" | "em_corte" | "fechada" | "cancelada";

export const STATUS_OC: { valor: StatusOc; rotulo: string }[] = [
  { valor: "aberta", rotulo: "Aguardando corte" },
  { valor: "em_corte", rotulo: "Em corte" },
  { valor: "fechada", rotulo: "Fechada" },
  { valor: "cancelada", rotulo: "Cancelada" },
];

export const CLASSE_STATUS_OC: Record<StatusOc, string> = {
  aberta: "neutra",
  em_corte: "destaque",
  fechada: "sucesso",
  cancelada: "perigo",
};

/** Espelha o OrdemCorteSerializer do backend (apps/producao/api/serializers.py). */
export interface OrdemCorte {
  id: number;
  numero: number;
  codigo: string;
  /** Códigos das referências da OC ("10000 + 20000"). */
  referencia_codigo: string;
  /** Uma referência: a descrição dela; várias: as resumidas juntas. */
  referencia_descricao: string;
  status: StatusOc;
  status_rotulo: string;
  pecas: number;
  observacoes: string;
  criada_em: string;
  criada_por: string | null;
  iniciada_em: string | null;
  iniciada_por: string | null;
  conferida_em: string | null;
  conferida_por: string | null;
  fechada_em: string | null;
  fechada_por: string | null;
}

export interface EventoOc {
  id: number;
  tipo: string;
  tipo_rotulo: string;
  ok: boolean;
  codigo_lido: string;
  mensagem: string;
  usuario: string | null;
  estacao: string | null;
  setor: string | null;
  criado_em: string;
}

export interface PacoteOc {
  id: number;
  numero: number;
  quantidade: number;
  codigo: string;
}

export interface ItemOc {
  id: number;
  referencia: number;
  referencia_codigo: string;
  produto: number;
  codigo: string;
  descricao: string;
  cor: string | null;
  tamanho: string | null;
  /** Pedida pelo PCP (não muda). */
  quantidade: number;
  /** Soma dos pacotes (o que foi cortado de fato). */
  cortada: number;
  pacotes: PacoteOc[];
}

export interface ParteCorte {
  nome: string;
  quantidade: number;
}

export interface ReferenciaOc {
  id: number;
  codigo: string;
  descricao: string;
  /** Partes do corte na ficha técnica: cada uma vira uma etiqueta por pacote dos SKUs desta referência. */
  partes: ParteCorte[];
}

/** Uma linha do pedido de uma OC de conjunto: o SKU do conjunto e as peças de cima e de baixo. */
export interface PedidoConjuntoOc {
  produto: string;
  descricao: string;
  ean: string;
  cor: string;
  tamanho: string;
  quantidade: number;
  cima: { codigo: string; tamanho: string } | null;
  baixo: { codigo: string; tamanho: string } | null;
}

/** OC de conjunto: pedida em conjuntos; os itens a cortar são dos subprodutos (somados). */
export interface ConjuntoOc {
  id: number;
  codigo: string;
  descricao: string;
  conjuntos: number;
  pedido: PedidoConjuntoOc[];
}

/** Referência na busca da nova OC. `conjunto`: é a referência de um conjunto (a OC só pode ter ela). */
export interface ReferenciaParaOc {
  id: number;
  codigo: string;
  descricao: string;
  conjunto: boolean;
  mae_codigo: string | null;
}

export interface OrdemCorteDetalhe extends OrdemCorte {
  /** OC de conjunto (null: OC comum). */
  conjunto: ConjuntoOc | null;
  referencias: ReferenciaOc[];
  /** Na ordem da OC: referência, cor, tamanho (a posição vai no código das etiquetas). */
  itens: ItemOc[];
  etiquetas: { total: number; bipadas: number };
  eventos: EventoOc[];
}

/** Espelha o EtiquetaSerializer: uma etiqueta = SKU × pacote × parte. */
export interface EtiquetaParte {
  id: number;
  codigo: string;
  produto: string;
  descricao: string;
  /** Descrição resumida da referência (até 25 letras), para a etiqueta. */
  descricao_resumida: string;
  cor: string | null;
  tamanho: string | null;
  pacote: number;
  pacotes: number;
  pecas: number;
  parte: string;
  por_peca: number;
  quantidade: number;
  bipada_em: string | null;
  bipada_por: string | null;
}

/** {item_id: [qtd do pacote 1, qtd do pacote 2, ...]} */
export type PacotesOc = Record<number, number[]>;

export interface LinhaGrade {
  produto: number;
  codigo: string;
  cor: string;
  tamanho: string;
  ativo: boolean;
}

export interface FiltrosOcs {
  busca: string;
  status: StatusOc | "";
  pagina: number;
}

export const POR_PAGINA = 100;
const CHAVE = ["producao", "ocs"] as const;

export function useOcs(filtros: FiltrosOcs) {
  const params = new URLSearchParams();
  if (filtros.busca.trim()) params.set("busca", filtros.busca.trim());
  if (filtros.status) params.set("status", filtros.status);
  if (filtros.pagina > 1) params.set("page", String(filtros.pagina));
  const query = params.toString() ? `?${params}` : "";
  return useQuery({
    queryKey: [...CHAVE, query],
    queryFn: ({ signal }) => api.get<Pagina<OrdemCorte>>(`/producao/ocs/${query}`, { sinal: signal }),
    placeholderData: keepPreviousData,
  });
}

export function useOc(id: number | null) {
  return useQuery({
    queryKey: [...CHAVE, "detalhe", id],
    queryFn: ({ signal }) => api.get<OrdemCorteDetalhe>(`/producao/ocs/${id}/`, { sinal: signal }),
    enabled: id !== null,
  });
}

export function useReferenciasOc(busca: string) {
  const query = busca.trim() ? `?${new URLSearchParams({ busca: busca.trim() })}` : "";
  return useQuery({
    queryKey: [...CHAVE, "referencias", query],
    queryFn: ({ signal }) =>
      api.get<ReferenciaParaOc[]>(`/producao/ocs/referencias/${query}`, {
        sinal: signal,
      }),
    placeholderData: keepPreviousData,
  });
}

export function useGrade(referencia: number | null) {
  return useQuery({
    queryKey: [...CHAVE, "grade", referencia],
    queryFn: ({ signal }) =>
      api.get<LinhaGrade[]>(`/producao/ocs/grade/?referencia=${referencia}`, { sinal: signal }),
    enabled: referencia !== null,
  });
}

export function useCriarOc() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: { itens: Record<number, number>; observacoes: string }) =>
      api.post<OrdemCorteDetalhe>("/producao/ocs/", dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useEtiquetasOc(id: number) {
  return useQuery({
    queryKey: [...CHAVE, "etiquetas", id],
    queryFn: ({ signal }) => api.get<EtiquetaParte[]>(`/producao/ocs/${id}/etiquetas/`, { sinal: signal }),
  });
}

/** Etiquetas das partes em ZPL (Zebra); `parametros` traz os ajustes da impressora e, opcional, ?ids=. */
export function buscarZplOc(id: number, parametros: string) {
  return api.get<Zpl>(`/producao/ocs/${id}/etiquetas-zpl/?${parametros}`);
}

/** Ações da OC que devolvem a OC atualizada (pacotes, conferir, desfazer, cancelar). */
function useAcaoOc<T>(caminho: string, corpo: (dados: T) => unknown) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dados }: { id: number; dados: T }) =>
      api.post<OrdemCorteDetalhe>(`/producao/ocs/${id}/${caminho}/`, corpo(dados)),
    onSuccess: (oc) => {
      queryClient.setQueryData([...CHAVE, "detalhe", oc.id], oc);
      return queryClient.invalidateQueries({ queryKey: CHAVE });
    },
  });
}

export const useSalvarPacotes = () => useAcaoOc("pacotes", (pacotes: PacotesOc) => ({ pacotes }));
export const useConferirOc = () => useAcaoOc("conferir", (pacotes: PacotesOc) => ({ pacotes }));
export const useDesfazerConferencia = () => useAcaoOc("desfazer-conferencia", () => undefined);

export function useCancelarOc() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.post<OrdemCorteDetalhe>(`/producao/ocs/${id}/cancelar/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function dataHora(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}
