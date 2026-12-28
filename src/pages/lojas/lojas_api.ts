import { useQuery } from "@tanstack/react-query";

import { api } from "@/api";

export interface MinhaLoja {
  id: number;
  nome: string;
}

/** As lojas que o usuário enxerga (MinhasLojasView: vínculo no cadastro do usuário; admin vê todas). */
export function useMinhasLojas() {
  return useQuery({
    queryKey: ["lojas", "minhas"],
    queryFn: ({ signal }) => api.get<MinhaLoja[]>("/lojas/minhas/", { sinal: signal }),
  });
}
