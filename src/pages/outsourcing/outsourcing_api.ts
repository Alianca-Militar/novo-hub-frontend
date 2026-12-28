import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";
import type { Pagina } from "@/pages/cadastros/produtos/produtos_api";

export type StatusEnvio = "montando" | "enviado" | "retornado" | "cancelado";

export const STATUS_ENVIO: { valor: StatusEnvio; rotulo: string }[] = [
  { valor: "montando", rotulo: "Montando" },
  { valor: "enviado", rotulo: "Na facção" },
  { valor: "retornado", rotulo: "Retornado" },
  { valor: "cancelado", rotulo: "Cancelado" },
];

export const CLASSE_STATUS_ENVIO: Record<StatusEnvio, string> = {
  montando: "neutra",
  enviado: "destaque",
  retornado: "sucesso",
  cancelado: "perigo",
};

/** Espelha dados_do_envio do backend (apps/producao/api/views_outsourcing.py). */
export interface Envio {
  id: number;
  codigo: string;
  status: StatusEnvio;
  status_rotulo: string;
  op: { id: number; codigo: string } | null;
  referencia: { codigo: string; descricao: string } | null;
  /** OP de conjunto: o retorno ainda é pela folha da OP (as peças boas não são contadas por facção). */
  conjunto: boolean;
  faccionista: { id: number; nome: string };
  tipo_peca: string;
  /** Texto com 2 casas ("2.50"). */
  valor_unitario: string;
  prazo_retorno: string;
  /** Na facção e passou do prazo. */
  atrasado: boolean;
  observacoes: string;
  criado_em: string;
  criado_por: string | null;
  enviado_em: string | null;
  enviado_por: string | null;
  retorno_desde: string | null;
  retornado_em: string | null;
  retornado_por: string | null;
  enviadas: number;
  /** Peças que voltaram e foram embaladas (base do pagamento). */
  boas: number;
  perdas: { motivo: string; rotulo: string; quantidade: number }[];
  /** boas × valor por peça ("25.00"). */
  valor: string;
  /** Só no detalhe. */
  pacotes?: {
    id: number;
    codigo: string;
    numero: number;
    total: number;
    produto: string;
    sku: string;
    quantidade: number;
  }[];
}

export interface FiltrosEnvios {
  busca: string;
  status: StatusEnvio | "";
  faccionista: string;
  atrasados: boolean;
  pagina: number;
}

export const POR_PAGINA = 100;
const CHAVE = ["producao", "envios"] as const;

export function useEnvios(filtros: FiltrosEnvios) {
  const params = new URLSearchParams();
  if (filtros.busca.trim()) params.set("busca", filtros.busca.trim());
  if (filtros.status) params.set("status", filtros.status);
  if (filtros.faccionista) params.set("faccionista", filtros.faccionista);
  if (filtros.atrasados) params.set("atrasados", "1");
  if (filtros.pagina > 1) params.set("page", String(filtros.pagina));
  const query = params.toString() ? `?${params}` : "";
  return useQuery({
    queryKey: [...CHAVE, query],
    queryFn: ({ signal }) => api.get<Pagina<Envio>>(`/producao/envios/${query}`, { sinal: signal }),
    placeholderData: keepPreviousData,
  });
}

export function useEnvio(id: number) {
  return useQuery({
    queryKey: [...CHAVE, "detalhe", id],
    queryFn: ({ signal }) => api.get<Envio>(`/producao/envios/${id}/`, { sinal: signal }),
  });
}

export interface EdicaoEnvio {
  tipo_peca?: string;
  valor_unitario?: string;
  prazo_retorno?: string;
  observacoes?: string;
}

/** Correção do PCP (vai para a auditoria). */
export function useEditarEnvio() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dados }: { id: number; dados: EdicaoEnvio }) =>
      api.post<Envio>(`/producao/envios/${id}/editar/`, dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["producao"] }),
  });
}

export interface Pagamento {
  de: string | null;
  ate: string | null;
  faccoes: {
    faccionista: { id: number; nome: string };
    envios: Envio[];
    enviadas: number;
    boas: number;
    perdas: number;
    valor: string;
  }[];
  total: { valor: string; boas: number };
}

/** Envios que voltaram no período (data do retorno), por facção. */
export function usePagamento(de: string, ate: string, faccionista: string) {
  const params = new URLSearchParams();
  if (de) params.set("de", de);
  if (ate) params.set("ate", ate);
  if (faccionista) params.set("faccionista", faccionista);
  return useQuery({
    queryKey: [...CHAVE, "pagamento", params.toString()],
    queryFn: ({ signal }) => api.get<Pagamento>(`/producao/envios/pagamento/?${params}`, { sinal: signal }),
    placeholderData: keepPreviousData,
  });
}

/** "2.50" → "R$ 2,50". */
export function reais(valor: string | number) {
  return Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** "2026-12-25" → "25/12/2026" (data sem hora, sem fuso). */
export function dataCurta(iso: string | null) {
  if (!iso) return "—";
  const [ano, mes, dia] = iso.slice(0, 10).split("-");
  return `${dia}/${mes}/${ano}`;
}

/** Espelha o EnvioViewSet.painel do backend (Dashboard do Outsourcing): o que está em cada facção agora. */
export interface LinhaPainel {
  faccionista: { id: number; nome: string };
  envios: number;
  pecas: number;
  atrasados: number;
  pecas_atrasadas: number;
  proximo_prazo: string | null;
  enviado_desde: string | null;
  /** Envios que já começaram a voltar (retorno parcial na embalagem). */
  retorno_parcial: number;
}

export interface Painel {
  faccoes: LinhaPainel[];
  totais: {
    faccoes: number;
    envios: number;
    pecas: number;
    atrasados: number;
    pecas_atrasadas: number;
    retornados_mes: number;
    boas_mes: number;
  };
}

export function usePainel() {
  return useQuery({
    queryKey: [...CHAVE, "painel"],
    queryFn: ({ signal }) => api.get<Painel>("/producao/envios/painel/", { sinal: signal }),
    refetchInterval: 60_000,
  });
}
