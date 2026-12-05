import type { RespostaLogin, Tokens, Usuario } from "../tipos";
import type { ArmazenamentoTokens } from "./tokens";

export class ErroApi extends Error {
  readonly status: number;
  readonly dados: unknown;

  constructor(status: number, dados: unknown, mensagem?: string) {
    super(mensagem ?? extrairMensagem(dados) ?? `Erro ${status}`);
    this.name = "ErroApi";
    this.status = status;
    this.dados = dados;
  }
}

function extrairMensagem(dados: unknown): string | undefined {
  if (dados && typeof dados === "object" && "detail" in dados) {
    return String((dados as { detail: unknown }).detail);
  }
  return undefined;
}

type Metodo = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface OpcoesRequisicao {
  corpo?: unknown;
  autenticar?: boolean;
  sinal?: AbortSignal;
}

export interface ConfigClienteApi {
  /** Base da API, ex.: "/api" (proxy do Vite) ou "https://hub.exemplo.com/api". */
  baseUrl: string;
  armazenamento: ArmazenamentoTokens;
  /** Chamado quando o refresh falha: a sessão acabou e o usuário precisa logar de novo. */
  aoExpirarSessao?: () => void;
}

export function criarClienteApi({ baseUrl, armazenamento, aoExpirarSessao }: ConfigClienteApi) {
  const base = baseUrl.replace(/\/$/, "");

  // Uma renovação por vez: o backend gira o refresh a cada uso, então duas renovações
  // simultâneas com o mesmo refresh fariam a segunda falhar e derrubar a sessão.
  let renovacaoEmAndamento: Promise<boolean> | null = null;

  async function chamar(metodo: Metodo, caminho: string, opcoes: OpcoesRequisicao, token?: string) {
    const headers: Record<string, string> = { Accept: "application/json" };
    // FormData (envio de arquivo): o navegador monta o Content-Type com o boundary.
    const ehArquivo = opcoes.corpo instanceof FormData;
    if (opcoes.corpo !== undefined && !ehArquivo) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;

    return fetch(`${base}${caminho}`, {
      method: metodo,
      headers,
      body:
        opcoes.corpo === undefined
          ? undefined
          : ehArquivo
            ? (opcoes.corpo as FormData)
            : JSON.stringify(opcoes.corpo),
      signal: opcoes.sinal,
    });
  }

  async function lerCorpo(resposta: Response): Promise<unknown> {
    if (resposta.status === 204) return null;
    const texto = await resposta.text();
    if (!texto) return null;
    try {
      return JSON.parse(texto);
    } catch {
      return texto;
    }
  }

  function renovar(): Promise<boolean> {
    renovacaoEmAndamento ??= (async () => {
      const refresh = armazenamento.ler()?.refresh;
      if (!refresh) return false;
      try {
        const resposta = await chamar("POST", "/auth/refresh/", { corpo: { refresh } });
        if (!resposta.ok) return false;
        armazenamento.salvar((await resposta.json()) as Tokens);
        return true;
      } catch {
        return false;
      }
    })().finally(() => {
      renovacaoEmAndamento = null;
    });
    return renovacaoEmAndamento;
  }

  async function requisitar<T>(metodo: Metodo, caminho: string, opcoes: OpcoesRequisicao = {}): Promise<T> {
    const autenticar = opcoes.autenticar ?? true;
    let resposta = await chamar(
      metodo,
      caminho,
      opcoes,
      autenticar ? armazenamento.ler()?.access : undefined,
    );

    if (resposta.status === 401 && autenticar) {
      if (await renovar()) {
        resposta = await chamar(metodo, caminho, opcoes, armazenamento.ler()?.access);
      } else {
        armazenamento.limpar();
        aoExpirarSessao?.();
      }
    }

    const dados = await lerCorpo(resposta);
    if (!resposta.ok) throw new ErroApi(resposta.status, dados);
    return dados as T;
  }

  return {
    get: <T>(caminho: string, opcoes?: OpcoesRequisicao) => requisitar<T>("GET", caminho, opcoes),
    post: <T>(caminho: string, corpo?: unknown, opcoes?: OpcoesRequisicao) =>
      requisitar<T>("POST", caminho, { ...opcoes, corpo }),
    put: <T>(caminho: string, corpo?: unknown, opcoes?: OpcoesRequisicao) =>
      requisitar<T>("PUT", caminho, { ...opcoes, corpo }),
    patch: <T>(caminho: string, corpo?: unknown, opcoes?: OpcoesRequisicao) =>
      requisitar<T>("PATCH", caminho, { ...opcoes, corpo }),
    delete: <T>(caminho: string, opcoes?: OpcoesRequisicao) => requisitar<T>("DELETE", caminho, opcoes),

    temSessao: () => armazenamento.ler() !== null,

    async login(login: string, senha: string): Promise<Usuario> {
      const resposta = await requisitar<RespostaLogin>("POST", "/auth/login/", {
        corpo: { username: login, password: senha },
        autenticar: false,
      });
      armazenamento.salvar({ access: resposta.access, refresh: resposta.refresh });
      return resposta.usuario;
    },

    async logout(): Promise<void> {
      const refresh = armazenamento.ler()?.refresh;
      armazenamento.limpar();
      if (refresh) {
        await requisitar("POST", "/auth/logout/", { corpo: { refresh }, autenticar: false }).catch(() => {});
      }
    },

    me: () => requisitar<Usuario>("GET", "/auth/me/"),

    /** Pede o link de redefinição por e-mail. Responde igual exista ou não o e-mail. */
    esqueciSenha: (email: string) =>
      requisitar<{ detail: string }>("POST", "/auth/senha/esqueci/", { corpo: { email }, autenticar: false }),

    redefinirSenha: (uid: string, token: string, novaSenha: string) =>
      requisitar<null>("POST", "/auth/senha/redefinir/", {
        corpo: { uid, token, nova_senha: novaSenha },
        autenticar: false,
      }),

    /** Primeira senha, pelo link do e-mail de convite. */
    criarSenha: (uid: string, token: string, novaSenha: string) =>
      requisitar<null>("POST", "/auth/senha/criar/", {
        corpo: { uid, token, nova_senha: novaSenha },
        autenticar: false,
      }),
  };
}

export type ClienteApi = ReturnType<typeof criarClienteApi>;
