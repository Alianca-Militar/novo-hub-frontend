import { useQuery } from "@tanstack/react-query";

import { api } from "@/api";

import { getTv } from "../tv_api";

/** Espelha o ProducaoTvView do backend (apps/producao/api/views_tv.py). */
export interface Acumulado {
  pecas: number;
  /** Peças ÷ horas úteis das faixas lançadas; null = nada lançado. */
  pecas_hora: number | null;
}

export interface FaixaTv {
  inicio: string;
  fim: string;
  situacao: "passada" | "atual" | "futura";
  total: number;
}

export interface CelulaTv {
  id: number;
  nome: string;
  /** Peças em cada faixa do dia (mesma ordem de `faixas`); null = não lançou. */
  faixas: (number | null)[];
  dia: Acumulado;
  mes: Acumulado;
}

export interface ProducaoTv {
  agora: string;
  data: string;
  faixas: FaixaTv[];
  celulas: CelulaTv[];
  dia: Acumulado;
  mes: Acumulado;
}

/** Atualiza a cada 30 s (cada contagem no tablet aparece em seguida). */
export function useProducaoTv(naTv = false) {
  return useQuery({
    queryKey: ["tv", "producao"],
    queryFn: ({ signal }) =>
      naTv
        ? getTv<ProducaoTv>("/producao/tv/producao/", signal)
        : api.get<ProducaoTv>("/producao/tv/producao/", { sinal: signal }),
    refetchInterval: 30_000,
    refetchIntervalInBackground: true,
  });
}
