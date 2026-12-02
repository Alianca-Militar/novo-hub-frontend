import { createContext, useContext } from "react";

import type { Usuario } from "@/shared";

export interface Sessao {
  usuario: Usuario | null;
  /** true enquanto confere, ao abrir o sistema, se o token salvo ainda vale. */
  carregando: boolean;
  entrar(login: string, senha: string): Promise<void>;
  sair(): Promise<void>;
}

/** Preenchido pelo <ProvedorSessao> (sessao.tsx). */
export const ContextoSessao = createContext<Sessao | null>(null);

export function useSessao(): Sessao {
  const sessao = useContext(ContextoSessao);
  if (!sessao) throw new Error("useSessao precisa estar dentro do <ProvedorSessao>");
  return sessao;
}
