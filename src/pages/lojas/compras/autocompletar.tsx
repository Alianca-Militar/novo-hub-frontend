import { useDeferredValue, useLayoutEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import {
  useBuscaFornecedor,
  useBuscaProdutoLoja,
  type FornecedorBusca,
  type ProdutoLojaBusca,
} from "./compras_api";

import "./compras.css";

/** Lista de sugestões presa ao campo, desenhada por cima da página (a tabela com rolagem não corta). */
function Sugestoes({ ancora, children }: { ancora: HTMLElement | null; children: ReactNode }) {
  const [posicao, setPosicao] = useState<{ top: number; left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    if (!ancora) return;
    const medir = () => {
      const r = ancora.getBoundingClientRect();
      setPosicao({ top: r.bottom + 2, left: r.left, width: Math.max(r.width, 360) });
    };
    medir();
    window.addEventListener("scroll", medir, true);
    window.addEventListener("resize", medir);
    return () => {
      window.removeEventListener("scroll", medir, true);
      window.removeEventListener("resize", medir);
    };
  }, [ancora]);
  if (!posicao) return null;
  return createPortal(
    <ul className="sugestoes-flutuantes" style={posicao}>
      {children}
    </ul>,
    document.body,
  );
}

function Autocompletar<T extends { id: number }>({
  placeholder,
  rotulo,
  usarBusca,
  linha,
  vazio,
  aoEscolher,
}: {
  placeholder: string;
  rotulo: string;
  usarBusca: (termo: string) => { data?: T[]; isFetching: boolean };
  linha: (item: T) => ReactNode;
  vazio: string;
  aoEscolher: (item: T) => void;
}) {
  const [texto, setTexto] = useState("");
  const [foco, setFoco] = useState(false);
  const [campo, setCampo] = useState<HTMLInputElement | null>(null);
  const termo = useDeferredValue(texto.trim());
  const { data, isFetching } = usarBusca(termo);
  return (
    <div className="autocompletar">
      <input
        ref={setCampo}
        aria-label={rotulo}
        placeholder={placeholder}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onFocus={() => setFoco(true)}
        onBlur={() => setTimeout(() => setFoco(false), 200)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setFoco(false);
        }}
      />
      {foco && termo.length >= 2 && (
        <Sugestoes ancora={campo}>
          {data?.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  aoEscolher(item);
                  setFoco(false);
                }}
              >
                {linha(item)}
              </button>
            </li>
          ))}
          {data?.length === 0 && !isFetching && <li className="nada">{vazio}</li>}
          {!data && isFetching && <li className="nada">Buscando…</li>}
        </Sugestoes>
      )}
    </div>
  );
}

export function BuscarFornecedor({ aoEscolher }: { aoEscolher: (f: FornecedorBusca) => void }) {
  return (
    <Autocompletar
      rotulo="Buscar fornecedor"
      placeholder="Digite o nome ou o CNPJ do fornecedor (Cadastros › Fornecedores)"
      usarBusca={useBuscaFornecedor}
      vazio="Nenhum fornecedor. Ele precisa estar no SAP (num tipo marcado em Cadastros)."
      aoEscolher={aoEscolher}
      linha={(f) => (
        <>
          <strong>{f.nome}</strong>
          <small>
            {f.sap_codigo} · {f.documento || "sem CNPJ"}
          </small>
        </>
      )}
    />
  );
}

export function BuscarProduto({ aoEscolher }: { aoEscolher: (p: ProdutoLojaBusca) => void }) {
  return (
    <Autocompletar
      rotulo="Buscar item"
      placeholder="Código PR ou descrição"
      usarBusca={useBuscaProdutoLoja}
      vazio="Nenhum item no catálogo PR."
      aoEscolher={aoEscolher}
      linha={(p) => (
        <>
          <strong>{p.codigo}</strong> {p.descricao}
        </>
      )}
    />
  );
}
