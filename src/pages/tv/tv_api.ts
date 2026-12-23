import { ErroApi } from "@/shared";

/**
 * TV em modo quiosque: não usa login de usuário. Fica com um token próprio (Cadastros → TVs), mandado como
 * "Authorization: TV <token>", que só abre a tela escolhida para ela.
 */
const BASE = (import.meta.env.VITE_API_URL ?? "/api").replace(/\/$/, "");
const CHAVE_TOKEN = "hub.tv.token";
const CHAVE_ATIVACAO = "hub.tv.ativacao";

export type TelaTv = "kanban" | "producao";

export interface TvLogada {
  nome: string;
  tela: TelaTv;
}

export interface Ativacao {
  codigo: string;
  chave: string;
  expira_em: string;
}

export type SituacaoAtivacao =
  | { situacao: "aguardando"; codigo: string; expira_em: string }
  | { situacao: "ativada"; token: string; tv: TvLogada };

function ler(chave: string) {
  try {
    return localStorage.getItem(chave);
  } catch {
    return null;
  }
}

function gravar(chave: string, valor: string | null) {
  try {
    if (valor === null) localStorage.removeItem(chave);
    else localStorage.setItem(chave, valor);
  } catch {
    // Sem armazenamento (janela anônima): a TV pede o código de novo ao recarregar.
  }
}

export const tokenTv = {
  ler: () => ler(CHAVE_TOKEN),
  salvar: (token: string) => gravar(CHAVE_TOKEN, token),
  limpar: () => gravar(CHAVE_TOKEN, null),
};

/** Código que está na tela (sobrevive a um recarregamento enquanto não vence). */
export const ativacaoGuardada = {
  ler(): Ativacao | null {
    const bruto = ler(CHAVE_ATIVACAO);
    if (!bruto) return null;
    try {
      const ativacao = JSON.parse(bruto) as Ativacao;
      return new Date(ativacao.expira_em).getTime() > Date.now() ? ativacao : null;
    } catch {
      return null;
    }
  },
  salvar: (ativacao: Ativacao) => gravar(CHAVE_ATIVACAO, JSON.stringify(ativacao)),
  limpar: () => gravar(CHAVE_ATIVACAO, null),
};

async function chamar<T>(metodo: "GET" | "POST", caminho: string, corpo?: unknown, sinal?: AbortSignal) {
  const headers: Record<string, string> = { Accept: "application/json" };
  const token = tokenTv.ler();
  if (token) headers.Authorization = `TV ${token}`;
  if (corpo !== undefined) headers["Content-Type"] = "application/json";
  const resposta = await fetch(`${BASE}${caminho}`, {
    method: metodo,
    headers,
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
    signal: sinal,
  });
  const texto = await resposta.text();
  let dados: unknown;
  try {
    dados = texto ? JSON.parse(texto) : null;
  } catch {
    dados = texto;
  }
  if (!resposta.ok) throw new ErroApi(resposta.status, dados);
  return dados as T;
}

/** GET de uma tela com o token da TV. */
export function getTv<T>(caminho: string, sinal?: AbortSignal) {
  return chamar<T>("GET", caminho, undefined, sinal);
}

export const apiTv = {
  pedirCodigo: () => {
    tokenTv.limpar();
    return chamar<Ativacao>("POST", "/cadastros/tv/ativacao/");
  },
  situacao: (chave: string) =>
    chamar<SituacaoAtivacao>("POST", "/cadastros/tv/ativacao/situacao/", { chave }),
  eu: (sinal?: AbortSignal) => getTv<TvLogada>("/cadastros/tv/eu/", sinal),
};

/** A TV foi desativada (ou o token não vale mais): volta para a tela do código. */
export function tvPerdeuAcesso(erro: unknown) {
  return erro instanceof ErroApi && (erro.status === 401 || erro.status === 403);
}
