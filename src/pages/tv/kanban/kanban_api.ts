import { useQuery } from "@tanstack/react-query";

import { api } from "@/api";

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
  | "devolvida";

export interface CardKanban {
  /** "pacote": um pacote da OP numa etapa (Preparação, Estoque 2...). */
  tipo: "oc" | "op" | "pacote" | "caixa";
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
  pacotes: { sku: string; numero: number; quantidade: number; marcado?: boolean }[];
  /** Só no card de pacote. */
  pacote?: { numero: number; total: number; sku: string };
  /** OP de conjunto: onde está a irmã ("Conjunto: parte de baixo OP00002 · Preparação"). */
  conjunto?: string | null;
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

/** Atualiza sozinho a cada 15 s; sem conexão, continua mostrando o último quadro. */
export function useKanban() {
  return useQuery({
    queryKey: ["tv", "kanban"],
    queryFn: ({ signal }) => api.get<Kanban>("/producao/tv/kanban/", { sinal: signal }),
    refetchInterval: 15_000,
    refetchIntervalInBackground: true,
  });
}
