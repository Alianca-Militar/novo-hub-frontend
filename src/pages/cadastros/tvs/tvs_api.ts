import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

export type TelaTv = "kanban" | "producao";

export const TELAS: { valor: TelaTv; rotulo: string }[] = [
  { valor: "kanban", rotulo: "Kanban da produção" },
  { valor: "producao", rotulo: "Produção hora a hora" },
];

/** Espelha o TvSerializer do backend (apps/cadastros/api/views_tvs.py). */
export interface Tv {
  id: number;
  nome: string;
  tela: TelaTv;
  tela_rotulo: string;
  ativo: boolean;
  ativada_em: string;
  ultimo_acesso: string | null;
}

const CHAVE = ["cadastros", "tvs"] as const;

export function useTvs() {
  return useQuery({
    queryKey: CHAVE,
    queryFn: ({ signal }) => api.get<Tv[]>("/cadastros/tvs/", { sinal: signal }),
    // O último acesso muda enquanto a tela está aberta.
    refetchInterval: 60_000,
  });
}

/** TV nova pelo código que aparece na tela dela. */
export function useAtivarTv() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: { codigo: string; nome: string; tela: TelaTv }) =>
      api.post<Tv>("/cadastros/tvs/", dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useEditarTv(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: { nome: string; tela: TelaTv }) => api.patch<Tv>(`/cadastros/tvs/${id}/`, dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

/** Liga a TV de novo (ou troca o aparelho) com o código da tela. */
export function useReativarTv(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (codigo: string) => api.post<Tv>(`/cadastros/tvs/${id}/reativar/`, { codigo }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useDesativarTv() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.post<Tv>(`/cadastros/tvs/${id}/desativar/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}
