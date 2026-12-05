import { useEffect, useRef, type FormEvent, type ReactNode } from "react";

import "./janela_formulario.css";

interface PropsJanelaFormulario {
  aberta: boolean;
  titulo: string;
  children: ReactNode;
  textoSalvar?: string;
  processando?: boolean;
  /** Erro geral (os erros de campo ficam embaixo de cada campo). */
  erro?: string | null;
  aoSalvar: () => void;
  aoFechar: () => void;
}

/** Janela (modal) com um formulário curto: cadastros pequenos como setores, caixas etc. Enter salva. */
export function JanelaFormulario({
  aberta,
  titulo,
  children,
  textoSalvar = "Salvar",
  processando = false,
  erro,
  aoSalvar,
  aoFechar,
}: PropsJanelaFormulario) {
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialogo.current;
    if (!el) return;
    if (aberta && !el.open) {
      el.showModal();
      el.querySelector<HTMLElement>("input:not([disabled]), select, textarea")?.focus();
    }
    if (!aberta && el.open) el.close();
  }, [aberta]);

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    aoSalvar();
  }

  return (
    <dialog
      ref={dialogo}
      className="janela-formulario cartao"
      onCancel={(e) => {
        e.preventDefault();
        if (!processando) aoFechar();
      }}
    >
      <form onSubmit={enviar} noValidate>
        <h2>{titulo}</h2>
        {erro && (
          <div className="alerta-erro" role="alert">
            {erro}
          </div>
        )}
        <div className="campos">{children}</div>
        <div className="botoes">
          <button type="button" className="botao botao-secundario" onClick={aoFechar} disabled={processando}>
            Cancelar
          </button>
          <button type="submit" className="botao botao-primario" disabled={processando}>
            {processando ? "Salvando…" : textoSalvar}
          </button>
        </div>
      </form>
    </dialog>
  );
}
