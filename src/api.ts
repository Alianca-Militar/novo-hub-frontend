import { armazenamentoLocal, criarClienteApi } from "@hub/shared";

/** Evento disparado quando a sessão expira (o refresh falhou). A sessão escuta e manda para o login. */
export const EVENTO_SESSAO_EXPIRADA = "hub:sessao-expirada";

export const api = criarClienteApi({
  baseUrl: import.meta.env.VITE_API_URL ?? "/api",
  armazenamento: armazenamentoLocal("hub.web.tokens"),
  aoExpirarSessao: () => window.dispatchEvent(new Event(EVENTO_SESSAO_EXPIRADA)),
});
