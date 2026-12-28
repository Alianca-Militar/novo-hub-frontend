import { useQuery } from "@tanstack/react-query";

import { api } from "@/api";

import { getTv } from "../tv_api";

/** Espelha o KanbanView do backend (apps/producao/api/views_tv.py). */
export type EstadoCard =
  | "aguardando"
  | "cortando"
  | "bipando"
  | "na_etapa"
  | "preparando"
  | "preparado"
  | "embalando"
  | "aguardando_entrada"
  | "devolvida"
  | "montando"
  | "na_faccao"
  | "retornando";

export interface CardKanban {
  /** "pacote": um pacote da OP numa etapa (Preparação, Estoque 2...). */
  /** "envio": um envio (romaneio ENV) para uma facção, na coluna Outsourcing. */
  tipo: "oc" | "op" | "pacote" | "caixa" | "envio";
  id: number;
  codigo: string;
  referencia: string;
  /** Descrição resumida da referência (ou a completa, se não tiver). */
  descricao: string;
  /** Cortadas (se já tem pacotes) ou pedidas. */
  pecas: number;
  estado: EstadoCard;
  /** Desde quando está neste estado (conta o tempo parado). */
  desde: string;
  etiquetas?: number;
  bipadas?: number;
  /** Só na Embalagem: peças já bipadas (EAN) de `pecas`. */
  embaladas?: number;
  /** Pacotes do corte: tamanho (e cor, se tiver mais de uma), número e peças. */
  /** `marcado`: aparece em verde (Estoque 1: já saiu; Produção: já entrou). */
  pacotes: { id: number; sku: string; numero: number; quantidade: number; marcado?: boolean }[];
  /** Só no card de pacote. */
  pacote?: { id: number; numero: number; total: number; sku: string };
  /** OP de conjunto: onde está a irmã ("Conjunto: parte de baixo OP00002 · Preparação"). */
  conjunto?: string | null;
  /** Ordem na fila do PCP (OC e OP; no pacote, a da OP). Menor = primeiro. */
  prioridade?: number;
  /** Só na OC: já foi conferida (tem etiquetas), então o PCP pode fechar o corte. */
  conferida?: boolean;
  /** OP e pacote. */
  destino?: "interno" | "outsourcing";
  /** OP: já entrou na embalagem. */
  embalando?: boolean;
  /** Pacote e envio: a OP dele. */
  op_id?: number;
  /** Só no card de envio: a facção, a OP e o prazo de retorno. `embaladas` = peças que já voltaram. */
  faccionista?: string;
  op_codigo?: string;
  prazo_retorno?: string;
  atrasado?: boolean;
}

export interface ColunaKanban {
  /** "fila" = coluna OCs (criadas pelo PCP, antes do corte); as outras são os setores. */
  setor: { codigo: string; nome: string; tipo: "producao" | "estoque" | "fila" };
  cards: CardKanban[];
  resumo: { fechadas_hoje?: number };
}

export interface Kanban {
  agora: string;
  colunas: ColunaKanban[];
}

/**
 * Atualiza sozinho a cada 15 s; sem conexão, continua mostrando o último quadro.
 * `naTv`: a TV em modo quiosque (token da TV, sem usuário logado).
 */
export function useKanban(naTv = false) {
  return useQuery({
    queryKey: ["tv", "kanban"],
    queryFn: ({ signal }) =>
      naTv
        ? getTv<Kanban>("/producao/tv/kanban/", signal)
        : api.get<Kanban>("/producao/tv/kanban/", { sinal: signal }),
    refetchInterval: 15_000,
    refetchIntervalInBackground: true,
  });
}
