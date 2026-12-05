import { ChevronLeft, ChevronRight } from "lucide-react";

import "./paginacao.css";

interface PropsPaginacao {
  total: number;
  porPagina: number;
  pagina: number;
  aoMudar: (pagina: number) => void;
  /** "produtos", "registros"... */
  rotulo: string;
}

/** Rodapé de listagem paginada pelo backend (DRF PageNumberPagination). Some se cabe numa página. */
export function Paginacao({ total, porPagina, pagina, aoMudar, rotulo }: PropsPaginacao) {
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  if (total <= porPagina) return null;
  return (
    <div className="paginacao">
      <span>
        {total} {rotulo} · página {pagina} de {totalPaginas}
      </span>
      <button
        type="button"
        className="botao botao-secundario botao-pequeno"
        disabled={pagina <= 1}
        onClick={() => aoMudar(pagina - 1)}
      >
        <ChevronLeft size={14} />
        Anterior
      </button>
      <button
        type="button"
        className="botao botao-secundario botao-pequeno"
        disabled={pagina >= totalPaginas}
        onClick={() => aoMudar(pagina + 1)}
      >
        Próxima
        <ChevronRight size={14} />
      </button>
    </div>
  );
}
