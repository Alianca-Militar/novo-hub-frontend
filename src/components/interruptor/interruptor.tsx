import "./interruptor.css";

interface PropsInterruptor {
  ligado: boolean;
  aoAlternar: (ligado: boolean) => void;
  /** Texto ao lado da chave (ex.: "Ativo"). */
  rotulo?: string;
  /** Nome para leitores de tela quando o rótulo visível não basta (ex.: "Ativar Maria"). */
  descricao?: string;
  desabilitado?: boolean;
  /** Explica por que está desabilitado (aparece ao passar o mouse). */
  dica?: string;
}

/** Chave liga/desliga (botão de deslizar). */
export function Interruptor({ ligado, aoAlternar, rotulo, descricao, desabilitado, dica }: PropsInterruptor) {
  return (
    <button
      type="button"
      role="switch"
      className="interruptor"
      aria-checked={ligado}
      aria-label={descricao}
      disabled={desabilitado}
      title={dica}
      onClick={() => aoAlternar(!ligado)}
    >
      <span className="trilho" aria-hidden="true">
        <span className="bolinha" />
      </span>
      {rotulo && <span className="rotulo">{rotulo}</span>}
    </button>
  );
}
