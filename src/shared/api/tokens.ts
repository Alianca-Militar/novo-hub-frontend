import type { Tokens } from "../tipos";

/** Onde os tokens JWT ficam guardados entre recarregamentos da página. */
export interface ArmazenamentoTokens {
  ler(): Tokens | null;
  salvar(tokens: Tokens): void;
  limpar(): void;
}

export function armazenamentoLocal(chave = "hub.tokens"): ArmazenamentoTokens {
  return {
    ler() {
      try {
        const bruto = localStorage.getItem(chave);
        return bruto ? (JSON.parse(bruto) as Tokens) : null;
      } catch {
        return null;
      }
    },
    salvar(tokens) {
      localStorage.setItem(chave, JSON.stringify(tokens));
    },
    limpar() {
      localStorage.removeItem(chave);
    },
  };
}
