import { useEffect } from "react";
import { createPortal } from "react-dom";

import { CodigoBarras } from "@/components/codigo_barras/codigo_barras";

import "./etiquetas.css";

/**
 * Etiquetas das caixas para imprimir (uma por página, no tamanho da etiqueta da Zebra). Fica fora da
 * tela: só aparece na impressão. Abre a janela de impressão ao montar e avisa quando ela fecha.
 */
export function ImpressaoEtiquetas({ codigos, aoTerminar }: { codigos: string[]; aoTerminar: () => void }) {
  useEffect(() => {
    window.addEventListener("afterprint", aoTerminar, { once: true });
    // Espera o React pôr as etiquetas na página antes de abrir a impressão.
    const espera = window.setTimeout(() => window.print(), 50);
    return () => {
      window.clearTimeout(espera);
      window.removeEventListener("afterprint", aoTerminar);
    };
  }, [aoTerminar]);

  return createPortal(
    <div className="impressao-etiquetas" aria-hidden>
      {codigos.map((codigo) => (
        <div key={codigo} className="etiqueta-caixa">
          <span className="titulo">Caixa</span>
          <div className="barras">
            <CodigoBarras texto={codigo} />
          </div>
          <strong className="codigo">{codigo}</strong>
        </div>
      ))}
    </div>,
    document.body,
  );
}
