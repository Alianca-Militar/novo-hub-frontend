import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { AcaoModulo } from "@/shared";

import { api } from "@/api";

/** Espelha o UsuarioAdminSerializer do backend (apps/contas/api/serializers.py). */
export interface UsuarioAdmin {
  id: number;
  nome: string;
  username: string;
  email: string;
  cargo: string;
  telefone: string;
  avatar_url: string;
  avatar_iniciais: string;
  is_active: boolean;
  is_staff: boolean;
  is_superuser: boolean;
  /** Admin marca; o usuário é obrigado a configurar o MFA. */
  mfa_obrigatorio: boolean;
  /** O usuário já configurou o MFA (só leitura). */
  mfa_ativo: boolean;
  google_habilitado: boolean;
  /** A conta Google já foi vinculada pelo usuário (só leitura). */
  google_vinculado: boolean;
  /** False enquanto o usuário não criou a senha pelo convite. */
  senha_definida: boolean;
  /** Setores onde o usuário bipa; no coletor ele escolhe entre eles. */
  setores: number[];
  /** Lojas que o usuário enxerga em Comercial › Lojas (uma só: entra direto nela). */
  lojas: number[];
  last_login: string | null;
  date_joined: string;
}

/** O que o formulário envia. Sem senha (convite por e-mail) e sem foto (o usuário coloca em Minha conta). */
export type DadosUsuario = Pick<
  UsuarioAdmin,
  | "nome"
  | "username"
  | "email"
  | "cargo"
  | "telefone"
  | "is_active"
  | "is_staff"
  | "mfa_obrigatorio"
  | "google_habilitado"
  | "setores"
  | "lojas"
>;

export type FiltroStatus = "ativos" | "inativos" | "todos";

export interface FiltrosUsuarios {
  busca: string;
  status: FiltroStatus;
}

const CHAVE = ["admin", "usuarios"] as const;

export function useUsuarios({ busca, status }: FiltrosUsuarios) {
  const params = new URLSearchParams();
  if (busca.trim()) params.set("busca", busca.trim());
  if (status !== "todos") params.set("status", status);
  const query = params.toString() ? `?${params}` : "";

  return useQuery({
    queryKey: [...CHAVE, "lista", busca.trim(), status],
    queryFn: ({ signal }) => api.get<UsuarioAdmin[]>(`/usuarios/${query}`, { sinal: signal }),
    placeholderData: (anterior) => anterior,
  });
}

export function useUsuario(id: number | undefined) {
  return useQuery({
    queryKey: [...CHAVE, "item", id],
    queryFn: ({ signal }) => api.get<UsuarioAdmin>(`/usuarios/${id}/`, { sinal: signal }),
    enabled: id !== undefined,
  });
}

/** Cria (sem id; dispara o e-mail de convite) ou altera (com id) um usuário. */
export function useSalvarUsuario(id?: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: Partial<DadosUsuario>) =>
      id === undefined
        ? api.post<UsuarioAdmin>("/usuarios/", dados)
        : api.patch<UsuarioAdmin>(`/usuarios/${id}/`, dados),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

/** Ativa ou desativa. Desativar encerra as sessões do usuário na hora. */
export function useAlterarStatusUsuario() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ativo }: { id: number; ativo: boolean }) =>
      api.patch<UsuarioAdmin>(`/usuarios/${id}/`, { is_active: ativo }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

/** Reenvia o convite (quem ainda não criou a senha) ou manda o link de redefinir a senha. */
export function useEnviarLinkSenha() {
  return useMutation({
    mutationFn: (id: number) =>
      api.post<{ tipo: "convite" | "redefinicao" }>(`/usuarios/${id}/enviar-link-senha/`),
  });
}

/** "Maria da Silva" → "maria.silva" (o backend numera se o login já existir). */
export function sugerirLogin(nome: string, ignorar?: number, sinal?: AbortSignal) {
  const params = new URLSearchParams({ nome });
  if (ignorar !== undefined) params.set("ignorar", String(ignorar));
  return api.get<{ login: string }>(`/usuarios/sugerir-login/?${params}`, { sinal });
}

// ---------- Permissões por módulo ----------

export type Acao = AcaoModulo;
export const ACOES: readonly Acao[] = ["visualizar", "criar", "editar", "excluir", "aprovar", "exportar"];

/** Uma linha da matriz: o módulo e o que o usuário pode fazer nele. */
export type PermissaoModulo = { modulo: string; modulo_nome: string } & Record<Acao, boolean>;

export function usePermissoes(id: number) {
  return useQuery({
    queryKey: [...CHAVE, "permissoes", id],
    queryFn: ({ signal }) => api.get<PermissaoModulo[]>(`/usuarios/${id}/permissoes/`, { sinal: signal }),
  });
}

/** Substitui todas as permissões do usuário. */
export function useSalvarPermissoes(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (linhas: PermissaoModulo[]) =>
      api.put<PermissaoModulo[]>(`/usuarios/${id}/permissoes/`, linhas),
    onSuccess: (linhas) => queryClient.setQueryData([...CHAVE, "permissoes", id], linhas),
  });
}
