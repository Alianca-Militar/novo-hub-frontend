import { useQuery } from "@tanstack/react-query";

import { api } from "@/api";

export type AcaoAuditoria =
  "criar" | "editar" | "excluir" | "login" | "login_falhou" | "logout" | "senha" | "permissoes" | "sessao";

export const ACOES_AUDITORIA: { valor: AcaoAuditoria; rotulo: string }[] = [
  { valor: "criar", rotulo: "Criou" },
  { valor: "editar", rotulo: "Editou" },
  { valor: "excluir", rotulo: "Excluiu" },
  { valor: "login", rotulo: "Entrou" },
  { valor: "login_falhou", rotulo: "Tentou entrar" },
  { valor: "logout", rotulo: "Saiu" },
  { valor: "senha", rotulo: "Senha" },
  { valor: "permissoes", rotulo: "Permissões" },
  { valor: "sessao", rotulo: "Sessão" },
];

/** Espelha o RegistroSerializer do backend (apps/auditoria/api/views.py). */
export interface RegistroAuditoria {
  id: number;
  quando: string;
  usuario: number | null;
  /** Vazio = feito pelo sistema (worker, migration...). */
  usuario_nome: string;
  acao: AcaoAuditoria;
  acao_rotulo: string;
  entidade: string;
  entidade_id: string;
  descricao: string;
  /** {"Campo": [antes, depois]} ou {"Detalhe": valor}. */
  alteracoes: Record<string, unknown>;
  ip: string | null;
  user_agent: string;
}

interface Pagina<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface FiltrosAuditoria {
  busca: string;
  acao: AcaoAuditoria | "";
  de: string;
  ate: string;
  entidade: string;
  entidade_id: string;
  pagina: number;
}

export const POR_PAGINA = 50;

export function useAuditoria(filtros: FiltrosAuditoria) {
  const params = new URLSearchParams();
  if (filtros.busca.trim()) params.set("busca", filtros.busca.trim());
  for (const campo of ["acao", "de", "ate", "entidade", "entidade_id"] as const) {
    if (filtros[campo]) params.set(campo, filtros[campo]);
  }
  if (filtros.pagina > 1) params.set("page", String(filtros.pagina));
  const query = params.toString() ? `?${params}` : "";

  return useQuery({
    queryKey: ["admin", "auditoria", query],
    queryFn: ({ signal }) => api.get<Pagina<RegistroAuditoria>>(`/auditoria/${query}`, { sinal: signal }),
    placeholderData: (anterior) => anterior,
  });
}
