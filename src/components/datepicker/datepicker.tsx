import { useId } from "react";

import "./datepicker.css";

interface PropsDatepicker {
  rotulo?: string;
  /** Data no formato da API: "AAAA-MM-DD" (ou "" para vazio). */
  valor: string;
  aoMudar(valor: string): void;
  min?: string;
  max?: string;
  obrigatorio?: boolean;
  desabilitado?: boolean;
  erro?: string;
}

/**
 * Campo de data. Usa o calendário nativo do navegador, que já mostra dd/mm/aaaa em pt-BR
 * e funciona bem no celular/coletor. O valor trafega sempre como "AAAA-MM-DD".
 */
export function Datepicker({ rotulo, valor, aoMudar, min, max, obrigatorio, desabilitado, erro }: PropsDatepicker) {
  const id = useId();

  return (
    <div className={`datepicker${erro ? " com-erro" : ""}`}>
      {rotulo && <label htmlFor={id}>{rotulo}</label>}
      <input
        id={id}
        type="date"
        value={valor}
        min={min}
        max={max}
        required={obrigatorio}
        disabled={desabilitado}
        aria-invalid={Boolean(erro)}
        onChange={(e) => aoMudar(e.target.value)}
      />
      {erro && <span className="mensagem-erro">{erro}</span>}
    </div>
  );
}

/** "2026-12-02" → "02/12/2026" (para exibir datas da API). */
export function formatarData(iso: string | null | undefined): string {
  if (!iso) return "";
  const [ano, mes, dia] = iso.slice(0, 10).split("-");
  return `${dia}/${mes}/${ano}`;
}

/** Data de hoje no fuso local, em "AAAA-MM-DD". */
export function hoje(): string {
  const agora = new Date();
  agora.setMinutes(agora.getMinutes() - agora.getTimezoneOffset());
  return agora.toISOString().slice(0, 10);
}
