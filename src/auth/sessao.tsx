import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

import { api, EVENTO_SESSAO_EXPIRADA } from "@/api";
import type { Usuario } from "@/shared";

import { ContextoSessao } from "./use_sessao";

/** Guarda quem está logado. Os componentes leem a sessão com useSessao() (use_sessao.ts). */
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

  const logado = usuario !== null;
  // Ao voltar para a aba, relê o usuário: permissões alteradas pelo admin valem sem novo login.
  useEffect(() => {
    if (!logado) return;
    const reler = () => {
      if (document.visibilityState === "visible")
        api
          .me()
          .then(setUsuario)
          .catch(() => {});
    };
    document.addEventListener("visibilitychange", reler);
    return () => document.removeEventListener("visibilitychange", reler);
  }, [logado]);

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

  const atualizarUsuario = useCallback((dados: Partial<Usuario>) => {
    setUsuario((atual) => (atual ? { ...atual, ...dados } : atual));
  }, []);

  const valor = useMemo(
    () => ({ usuario, carregando, entrar, sair, atualizarUsuario }),
    [usuario, carregando, entrar, sair, atualizarUsuario],
  );
  return <ContextoSessao.Provider value={valor}>{children}</ContextoSessao.Provider>;
}
