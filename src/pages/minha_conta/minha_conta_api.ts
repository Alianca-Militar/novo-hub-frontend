import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

/** Espelha o MinhaContaSerializer do backend (apps/contas/api/serializers.py). */
export interface MinhaConta {
  id: number;
  nome: string;
  /** Só leitura: só o admin altera login e e-mail. */
  username: string;
  email: string;
  cargo: string;
  telefone: string;
  avatar_url: string;
  avatar_iniciais: string;
  is_staff: boolean;
  is_superuser: boolean;
  mfa_obrigatorio: boolean;
  mfa_ativo: boolean;
  google_habilitado: boolean;
}

export type DadosConta = Pick<MinhaConta, "nome" | "cargo" | "telefone">;

/** Um aparelho logado nesta conta. */
export interface SessaoAtiva {
  id: string;
  /** "Chrome · Windows" */
  aparelho: string;
  ip: string | null;
  criada_em: string;
  ultimo_uso: string;
  /** É o aparelho que está usando agora. */
  atual: boolean;
}

const CHAVE = ["minha-conta"] as const;
const CHAVE_SESSOES = [...CHAVE, "sessoes"] as const;

export function useMinhaConta() {
  return useQuery({
    queryKey: CHAVE,
    queryFn: ({ signal }) => api.get<MinhaConta>("/conta/", { sinal: signal }),
  });
}

export function useSalvarConta() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: DadosConta) => api.patch<MinhaConta>("/conta/", dados),
    onSuccess: (conta) => queryClient.setQueryData(CHAVE, conta),
  });
}

export function useEnviarAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (arquivo: File) => {
      const corpo = new FormData();
      corpo.append("arquivo", arquivo);
      return api.post<MinhaConta>("/conta/avatar/", corpo);
    },
    onSuccess: (conta) => queryClient.setQueryData(CHAVE, conta),
  });
}

export function useRemoverAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.delete<MinhaConta>("/conta/avatar/"),
    onSuccess: (conta) => queryClient.setQueryData(CHAVE, conta),
  });
}

/** Troca a senha. Este aparelho continua logado; os outros saem. */
export function useTrocarSenha() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: { senha_atual: string; nova_senha: string }) =>
      api.post<null>("/conta/senha/", dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE_SESSOES }),
  });
}

export function useSessoes() {
  return useQuery({
    queryKey: CHAVE_SESSOES,
    queryFn: ({ signal }) => api.get<SessaoAtiva[]>("/conta/sessoes/", { sinal: signal }),
  });
}

export function useEncerrarSessao() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post<null>(`/conta/sessoes/${id}/encerrar/`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE_SESSOES }),
  });
}

export function useEncerrarOutrasSessoes() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<{ encerradas: number }>("/conta/sessoes/encerrar-outras/"),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE_SESSOES }),
  });
}
