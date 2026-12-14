import { mensagemDeErro } from "@/shared";
import { ArrowLeft, Printer } from "lucide-react";
import { createPortal } from "react-dom";
import { Link, useParams } from "react-router";

import { CodigoBarras } from "@/components/codigo_barras/codigo_barras";

import { dataHora, useOp, type OrdemProducaoDetalhe } from "../ordens_producao/ordens_producao_api";

// Mesma folha A4 da OC (prévia na tela + cópia só para a impressão), com o que é só da OP.
import "../imprimir_oc/imprimir_oc.css";
import "./imprimir_op.css";

/** 0000010302 → "000001 03 02" (OC, SKU, pacote). */
function agrupar(codigo: string) {
  const partes = /^(\d{6})(\d{2})(\d{2})$/.exec(codigo);
  return partes ? partes.slice(1).join(" ") : codigo;
}

/** PCP → OP → Imprimir: a folha da OP (A4) com o código da OP e um código de barras por pacote. */
export function ImprimirOp() {
  const id = Number(useParams().id);
  const { data: op, isPending, error } = useOp(id);

  if (isPending) return <p className="carregando-tela">Carregando…</p>;
  if (error || !op) {
    return (
      <div className="alerta-erro" role="alert">
        {mensagemDeErro(error, "Não foi possível carregar a OP.")} <Link to="/pcp/ops">Voltar</Link>
      </div>
    );
  }

  return (
    <div className="pagina-imprimir-oc">
      <div className="barra-impressao">
        <Link to={`/pcp/ops/${op.id}`} className="botao-link voltar">
          <ArrowLeft size={16} />
          Voltar
        </Link>
        <button className="botao botao-primario" onClick={() => window.print()}>
          <Printer size={16} />
          Imprimir
        </button>
      </div>

      <div className="previa-folha">
        <FolhaOp op={op} />
      </div>

      {createPortal(
        <div className="impressao-oc" aria-hidden>
          <FolhaOp op={op} />
        </div>,
        document.body,
      )}
    </div>
  );
}

function FolhaOp({ op }: { op: OrdemProducaoDetalhe }) {
  // # dos pacotes corre pela OP inteira: posição de cada item no total.
  const inicio = op.itens.map((_, i) =>
    op.itens.slice(0, i).reduce((soma, it) => soma + it.pacotes.length, 0),
  );

  return (
    <article className="folha-oc folha-op">
      <header>
        <div>
          <h1>Ordem de Produção — {op.codigo}</h1>
          <p className="referencia">
            Família: {op.referencia_codigo} · {op.referencia_descricao} ({op.itens.length}{" "}
            {op.itens.length === 1 ? "item" : "itens"})
          </p>
          {op.conjunto && (
            <p className="referencia">
              Conjunto {op.conjunto.codigo} · {op.conjunto.posicao_rotulo}
              {op.conjunto.irmas
                .map((i) => ` · irmã ${i.codigo} (${i.posicao_rotulo.toLowerCase()})`)
                .join("")}
            </p>
          )}
        </div>
        <div className="codigo-oc">
          <div className="barras">
            <CodigoBarras texto={op.codigo} />
          </div>
          <strong>{op.codigo}</strong>
        </div>
      </header>

      <dl>
        <div>
          <dt>Data</dt>
          <dd>{dataHora(op.criada_em)}</dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>{op.status_rotulo}</dd>
        </div>
        <div>
          <dt>Qtd total</dt>
          <dd>{op.pecas} un</dd>
        </div>
        <div>
          <dt>Destino</dt>
          <dd>
            {op.destino_rotulo}
            {op.faccionista && ` · ${op.faccionista}`}
          </dd>
        </div>
        <div>
          <dt>Início da produção</dt>
          <dd>{dataHora(op.iniciada_em)}</dd>
        </div>
        <div>
          <dt>Fim da produção</dt>
          <dd>{dataHora(op.finalizada_em)}</dd>
        </div>
        <div className="largo">
          <dt>Observações</dt>
          <dd>{op.observacoes || "—"}</dd>
        </div>
      </dl>

      {op.itens.map((item, i) => (
        <section key={item.id} className="item-op">
          <h2>
            {item.codigo} — {item.descricao} · {item.quantidade} un
            {item.oc && <span> (OC {item.oc})</span>}
          </h2>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Pacote</th>
                <th className="numero">Qtd</th>
                <th className="obs">Observação</th>
                <th className="codigo-pacote">Código do pacote</th>
              </tr>
            </thead>
            <tbody>
              {item.pacotes.map((pacote, j) => {
                return (
                  <tr key={pacote.numero}>
                    <td>{inicio[i] + j + 1}</td>
                    <td>
                      Pct {pacote.numero}/{pacote.total}
                    </td>
                    <td className="numero">{pacote.quantidade}</td>
                    <td className="obs" />
                    <td className="codigo-pacote">
                      {pacote.codigo ? (
                        <>
                          <div className="barras-pacote">
                            <CodigoBarras texto={pacote.codigo} />
                          </div>
                          <small>{agrupar(pacote.codigo)}</small>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ))}

      <footer className="assinaturas">
        <div>Responsável PCP</div>
        <div>Produção</div>
      </footer>
    </article>
  );
}
