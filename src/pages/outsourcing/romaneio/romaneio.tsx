import { mensagemDeErro } from "@/shared";
import { ArrowLeft, Printer } from "lucide-react";
import { createPortal } from "react-dom";
import { Link, useParams } from "react-router";

import { CodigoBarras } from "@/components/codigo_barras/codigo_barras";

import { dataCurta, reais, useEnvio, type Envio } from "../outsourcing_api";
import { dataHora } from "@/pages/pcp/ordens_producao/ordens_producao_api";

// Mesma folha A4 da OC/OP (prévia na tela + cópia só para a impressão).
import "@/pages/pcp/imprimir_oc/imprimir_oc.css";
import "@/pages/pcp/imprimir_op/imprimir_op.css";
import "./romaneio.css";

/**
 * PCP → Facções → Romaneio: a folha que vai com os pacotes para a facção. O código de barras do envio (ENV...)
 * é o que a embalagem bipa quando as peças voltam.
 */
export function Romaneio() {
  const id = Number(useParams().id);
  const { data: envio, isPending, error } = useEnvio(id);

  if (isPending) return <p className="carregando-tela">Carregando…</p>;
  if (error || !envio) {
    return (
      <div className="alerta-erro" role="alert">
        {mensagemDeErro(error, "Não foi possível carregar o envio.")}{" "}
        <Link to="/outsourcing/envios">Voltar</Link>
      </div>
    );
  }

  return (
    <div className="pagina-imprimir-oc">
      <div className="barra-impressao">
        <Link to="/outsourcing/envios" className="botao-link voltar">
          <ArrowLeft size={16} />
          Voltar
        </Link>
        <button className="botao botao-primario" onClick={() => window.print()}>
          <Printer size={16} />
          Imprimir
        </button>
      </div>

      <div className="previa-folha">
        <FolhaRomaneio envio={envio} />
      </div>

      {createPortal(
        <div className="impressao-oc" aria-hidden>
          <FolhaRomaneio envio={envio} />
        </div>,
        document.body,
      )}
    </div>
  );
}

function FolhaRomaneio({ envio }: { envio: Envio }) {
  const pacotes = envio.pacotes ?? [];
  return (
    <article className="folha-oc folha-op folha-romaneio">
      <header>
        <div>
          <h1>Romaneio de envio — {envio.codigo}</h1>
          <p className="referencia">
            Facção: <strong>{envio.faccionista.nome}</strong>
          </p>
          {envio.referencia && (
            <p className="referencia">
              {envio.op?.codigo} · {envio.referencia.codigo} · {envio.referencia.descricao}
            </p>
          )}
        </div>
        <div className="codigo-oc">
          <div className="barras">
            <CodigoBarras texto={envio.codigo} />
          </div>
          <strong>{envio.codigo}</strong>
        </div>
      </header>

      <dl>
        <div>
          <dt>Saída</dt>
          <dd>{dataHora(envio.enviado_em)}</dd>
        </div>
        <div>
          <dt>Prazo de retorno</dt>
          <dd>{dataCurta(envio.prazo_retorno)}</dd>
        </div>
        <div>
          <dt>Peças</dt>
          <dd>{envio.enviadas} un</dd>
        </div>
        <div>
          <dt>Tipo de peça</dt>
          <dd>{envio.tipo_peca || "—"}</dd>
        </div>
        <div>
          <dt>Valor por peça</dt>
          <dd>{reais(envio.valor_unitario)}</dd>
        </div>
        <div>
          <dt>Enviado por</dt>
          <dd>{envio.enviado_por ?? "—"}</dd>
        </div>
        <div className="largo">
          <dt>Observações</dt>
          <dd>{envio.observacoes || "—"}</dd>
        </div>
      </dl>

      <section className="item-op">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>SKU</th>
              <th>Pacote</th>
              <th className="numero">Qtd</th>
              <th className="obs">Conferido na volta</th>
            </tr>
          </thead>
          <tbody>
            {pacotes.map((p, i) => (
              <tr key={p.id}>
                <td>{i + 1}</td>
                <td>
                  {p.produto} {p.sku && <small>({p.sku})</small>}
                </td>
                <td>
                  Pct {p.numero}/{p.total} · {p.codigo}
                </td>
                <td className="numero">{p.quantidade}</td>
                <td className="obs" />
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3}>Total</td>
              <td className="numero">{envio.enviadas}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </section>

      <p className="aviso-retorno">
        No retorno, a embalagem bipa este romaneio ({envio.codigo}) e o EAN de cada peça. O pagamento é das
        peças boas que voltaram.
      </p>

      <footer className="assinaturas">
        <div>Saída (Aliança)</div>
        <div>Recebido pela facção</div>
      </footer>
    </article>
  );
}
