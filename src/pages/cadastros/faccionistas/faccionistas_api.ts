import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

/** Espelha o FaccionistaSerializer do backend (apps/cadastros/api/serializers_faccoes.py). */
export interface Faccionista {
  id: number;
  nome: string;
  contato: string;
  /** Só dígitos, com DDD ("32999142162"). */
  telefone: string;
  email: string;
  endereco: string;
  observacoes: string;
  ativo: boolean;
  atualizado_em: string;
}

export type DadosFaccionista = Pick<
  Faccionista,
  "nome" | "contato" | "telefone" | "email" | "endereco" | "observacoes"
>;

export interface FiltrosFaccionistas {
  busca: string;
  status: "ativos" | "inativos" | "";
}

const CHAVE = ["cadastros", "faccionistas"] as const;

export function useFaccionistas(filtros: FiltrosFaccionistas) {
  const params = new URLSearchParams();
  if (filtros.busca.trim()) params.set("busca", filtros.busca.trim());
  if (filtros.status) params.set("status", filtros.status);
  const query = params.toString() ? `?${params}` : "";
  return useQuery({
    queryKey: [...CHAVE, query],
    queryFn: ({ signal }) => api.get<Faccionista[]>(`/cadastros/faccionistas/${query}`, { sinal: signal }),
    placeholderData: keepPreviousData,
  });
}

export function useFaccionista(id: number) {
  return useQuery({
    queryKey: [...CHAVE, id],
    queryFn: ({ signal }) => api.get<Faccionista>(`/cadastros/faccionistas/${id}/`, { sinal: signal }),
  });
}

/** Cria (sem id) ou altera (com id) o faccionista; também serve para ativar/desativar ({ ativo }). */
export function useSalvarFaccionista(id?: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: Partial<DadosFaccionista & { ativo: boolean }>) =>
      id === undefined
        ? api.post<Faccionista>("/cadastros/faccionistas/", dados)
        : api.patch<Faccionista>(`/cadastros/faccionistas/${id}/`, dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

/** "32999142162" → "(32) 99914-2162"; "3232151234" → "(32) 3215-1234". */
export function formatarTelefone(digitos: string): string {
  const achado = /^(\d{2})(\d{4,5})(\d{4})$/.exec(digitos);
  return achado ? `(${achado[1]}) ${achado[2]}-${achado[3]}` : digitos;
}
