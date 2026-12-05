import { useEffect, useRef, type ReactNode } from "react";

import "./confirmacao.css";

interface PropsConfirmacao {
  aberta: boolean;
  titulo: string;
  children: ReactNode;
  textoConfirmar: string;
  /** "perigo" deixa o botão vermelho (desativar, cancelar, excluir…). */
  tipo?: "normal" | "perigo";
  processando?: boolean;
  erro?: string | null;
  aoConfirmar: () => void;
  aoCancelar: () => void;
}

/** Janela de confirmação (modal). Esc ou "Cancelar" fecham sem confirmar. */
export function Confirmacao({
  aberta,
  titulo,
  children,
  textoConfirmar,
  tipo = "normal",
  processando = false,
  erro,
  aoConfirmar,
  aoCancelar,
}: PropsConfirmacao) {
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialogo.current;
    if (!el) return;
    if (aberta && !el.open) el.showModal();
    if (!aberta && el.open) el.close();
  }, [aberta]);

  return (
    <dialog
      ref={dialogo}
      className="confirmacao cartao"
      onCancel={(e) => {
        e.preventDefault();
        if (!processando) aoCancelar();
      }}
    >
      <h2>{titulo}</h2>
      <div className="texto">{children}</div>
      {erro && (
        <div className="alerta-erro" role="alert">
          {erro}
        </div>
      )}
      <div className="botoes">
        <button className="botao botao-secundario" onClick={aoCancelar} disabled={processando}>
          Cancelar
        </button>
        <button
          className={`botao ${tipo === "perigo" ? "botao-perigo" : "botao-primario"}`}
          onClick={aoConfirmar}
          disabled={processando}
          autoFocus
        >
          {processando ? "Aguarde…" : textoConfirmar}
        </button>
      </div>
    </dialog>
  );
}
