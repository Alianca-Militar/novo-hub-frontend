import { useQuery } from "@tanstack/react-query";

import { api } from "@/api";

/** Espelha o DashboardPcpView do backend (apps/producao/api/views_relatorios.py). */
export interface DashboardPcp {
  ocs: Record<"aberta" | "em_corte" | "fechada" | "cancelada", number>;
  ops: Record<"gerada" | "em_producao" | "produzida" | "finalizada" | "cancelada", number>;
  pecas_em_producao: number;
  /** Apontamento hora a hora de hoje. */
  produzidas_hoje: number;
  /** Peças que a Expedição recebeu hoje (entrada no estoque). */
  entradas_hoje: number;
  por_etapa: { etapa: string; ops: number; pecas: number }[];
  /** OPs abertas há mais tempo na etapa atual. */
  paradas: {
    id: number;
    codigo: string;
    referencia: string;
    etapa: string;
    desde: string;
    horas: number;
    pecas: number;
    destino: "interno" | "outsourcing";
  }[];
  ultimas_ocs: { id: number; codigo: string; status: string; status_rotulo: string; criada_em: string }[];
}

export function useDashboardPcp() {
  return useQuery({
    queryKey: ["producao", "relatorios", "dashboard"],
    queryFn: ({ signal }) => api.get<DashboardPcp>("/producao/relatorios/dashboard/", { sinal: signal }),
    refetchInterval: 60_000,
  });
}
