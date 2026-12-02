import type { Usuario } from "@hub/shared";
import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { api, EVENTO_SESSAO_EXPIRADA } from "@/api";

interface Sessao {
  usuario: Usuario | null;
  /** true enquanto confere, ao abrir o sistema, se o token salvo ainda vale. */
  carregando: boolean;
  entrar(login: string, senha: string): Promise<void>;
  sair(): Promise<void>;
}

const ContextoSessao = createContext<Sessao | null>(null);

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(api.temSessao());

  // Ao abrir: se há token salvo, busca o usuário (o cliente renova o access se precisar).
  useEffect(() => {
    if (!api.temSessao()) return;
    api
      .me()
      .then(setUsuario)
      .catch(() => setUsuario(null))
      .finally(() => setCarregando(false));
  }, []);

  // Refresh falhou em qualquer chamada: a sessão acabou.
  useEffect(() => {
    const encerrar = () => {
      setUsuario(null);
      queryClient.clear();
    };
    window.addEventListener(EVENTO_SESSAO_EXPIRADA, encerrar);
    return () => window.removeEventListener(EVENTO_SESSAO_EXPIRADA, encerrar);
  }, [queryClient]);

  const entrar = useCallback(async (login: string, senha: string) => {
    setUsuario(await api.login(login, senha));
  }, []);

  const sair = useCallback(async () => {
    await api.logout();
    setUsuario(null);
    queryClient.clear();
  }, [queryClient]);

  const valor = useMemo(() => ({ usuario, carregando, entrar, sair }), [usuario, carregando, entrar, sair]);
  return <ContextoSessao.Provider value={valor}>{children}</ContextoSessao.Provider>;
}

export function useSessao(): Sessao {
  const sessao = useContext(ContextoSessao);
  if (!sessao) throw new Error("useSessao precisa estar dentro do <ProvedorSessao>");
  return sessao;
}
