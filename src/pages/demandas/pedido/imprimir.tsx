import { mensagemDeErro } from "@/shared";
import { ArrowLeft, Printer } from "lucide-react";
import { createPortal } from "react-dom";
import { Link, useParams } from "react-router";

import { dataHora } from "@/pages/pcp/ordens_producao/ordens_producao_api";

import { dataCurta, nomeItem, usePedidoPcp, type PedidoPcp } from "../demandas_api";

// Mesma folha A4 da OC/OP (prévia na tela + cópia só para a impressão).
import "@/pages/pcp/imprimir_oc/imprimir_oc.css";
import "../demandas.css";

/** A folha do pedido da loja para a produção/expedição (o que foi pedido, atendido, o que falta). */
export function ImprimirPedidoDemanda() {
  const id = Number(useParams().id);
  const { data, error } = usePedidoPcp(id);
  if (error) return <div className="alerta-erro">{mensagemDeErro(error, "Não foi possível carregar.")}</div>;
  if (!data) return <p className="carregando-tela">Carregando…</p>;
  return (
    <div className="pagina-imprimir-oc">
      <div className="barra-impressao">
        <Link to={`/demandas/pedidos/${id}`} className="botao-link voltar">
          <ArrowLeft size={16} /> Voltar
        </Link>
        <button className="botao botao-primario" onClick={() => window.print()}>
          <Printer size={16} /> Imprimir
        </button>
      </div>
      <div className="previa-folha">
        <Folha pedido={data} />
      </div>
      {createPortal(
        <div className="impressao-oc" aria-hidden>
          <Folha pedido={data} />
        </div>,
        document.body,
      )}
    </div>
  );
}

function Folha({ pedido: p }: { pedido: PedidoPcp }) {
  const n = (v: number) => v || "—";
  return (
    <article className="folha-oc folha-bordado">
      <header>
        <div>
          <h1>Pedido de loja — {p.codigo}</h1>
          <p className="referencia">
            {p.loja.nome}
            {p.urgente && <strong> · URGENTE</strong>}
            {p.tipo === "personalizado" && " · personalizado"}
          </p>
        </div>
      </header>
      <dl>
        <div>
          <dt>Quem pediu</dt>
          <dd>{p.criado_por ?? "—"}</dd>
        </div>
        <div>
          <dt>Enviado</dt>
          <dd>{dataCurta(p.enviado_em)}</dd>
        </div>
        <div>
          <dt>Entregar até</dt>
          <dd>{dataCurta(p.data_limite)}</dd>
        </div>
        <div>
          <dt>Impresso em</dt>
          <dd>{dataHora(new Date().toISOString())}</dd>
        </div>
        {p.observacao && (
          <div className="largo">
            <dt>Observação</dt>
            <dd>{p.observacao}</dd>
          </div>
        )}
      </dl>
      <table>
        <thead>
          <tr>
            <th>Produto</th>
            <th>Tipo</th>
            <th className="numero">Pedida</th>
            <th className="numero">Atendida</th>
            <th className="numero">Falta</th>
            <th className="numero">Em prod.</th>
          </tr>
        </thead>
        <tbody>
          {p.itens.map((i) => {
            const { codigo, nome } = nomeItem(i);
            return (
              <tr key={i.id}>
                <td>
                  <strong>{codigo}</strong> {nome}
                  {i.observacao && <div className="obs">{i.observacao}</div>}
                  {i.camisas.map((c) => (
                    <div key={c.id} className="obs">
                      {c.texto} × {c.quantidade}
                    </div>
                  ))}
                </td>
                <td>{i.tipo_rotulo}</td>
                <td className="numero">{i.quantidade}</td>
                <td className="numero">{n(i.atendida)}</td>
                <td className="numero">{n(i.falta)}</td>
                <td className="numero">{n(i.em_producao)}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={2}>Totais</td>
            <td className="numero">{p.totais.quantidade}</td>
            <td className="numero">{p.totais.atendida}</td>
            <td className="numero">{p.totais.falta}</td>
            <td />
          </tr>
        </tfoot>
      </table>
      <p className="assinatura">Conferente: ______________________________</p>
    </article>
  );
}
