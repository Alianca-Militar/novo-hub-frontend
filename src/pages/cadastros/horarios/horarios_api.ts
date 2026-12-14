import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

export type TipoFaixa = "produtiva" | "pausa";

/** Espelha o FaixaHorarioSerializer do backend (apps/cadastros/api/serializers_horarios.py). */
export interface FaixaHorario {
  id: number;
  /** 0 = segunda … 6 = domingo. */
  dia: number;
  dia_rotulo: string;
  inicio: string; // "07:00"
  fim: string;
  /** Duração da faixa. */
  minutos: number;
  /** Produtiva: a duração menos as pausas que ficam dentro dela (é o que a meta usa). Pausa: = minutos. */
  minutos_uteis: number;
  /** Pausa dentro de uma faixa produtiva: o id dela. */
  dentro_de: number | null;
  tipo: TipoFaixa;
  tipo_rotulo: string;
  descricao: string;
}

export type DadosFaixa = Pick<FaixaHorario, "dia" | "inicio" | "fim" | "tipo" | "descricao">;

export const DIAS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];

const CHAVE = ["cadastros", "horarios"] as const;

/** Todas as faixas da semana (são poucas: a tela filtra por dia). */
export function useHorarios() {
  return useQuery({
    queryKey: CHAVE,
    queryFn: ({ signal }) => api.get<FaixaHorario[]>("/cadastros/horarios/", { sinal: signal }),
  });
}

/** Cria (sem id) ou altera (com id) uma faixa. */
export function useSalvarFaixa(id?: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: DadosFaixa) =>
      id === undefined
        ? api.post<FaixaHorario>("/cadastros/horarios/", dados)
        : api.patch<FaixaHorario>(`/cadastros/horarios/${id}/`, dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useExcluirFaixa() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete<void>(`/cadastros/horarios/${id}/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

/** Troca as faixas dos dias `para` pelas do dia `de`. */
export function useCopiarDia() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: { de: number; para: number[] }) =>
      api.post<FaixaHorario[]>("/cadastros/horarios/copiar/", dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

/** 450 → "7h30"; 60 → "1h"; 15 → "15 min". */
export function duracao(minutos: number) {
  if (minutos < 60) return `${minutos} min`;
  const resto = minutos % 60;
  return `${Math.floor(minutos / 60)}h${resto ? String(resto).padStart(2, "0") : ""}`;
}
