import { mensagemDeErro } from "@/shared";
import { Link, useParams } from "react-router";

import { CLASSE_STATUS, dataCurta, useDashboardLoja, type ResumoPedido } from "../pedidos_api";

import "../lojas_paginas.css";

/** Loja › Dashboard: pedidos em aberto, urgentes, peças reservadas e pendentes de produção, últimos pedidos. */
export function DashboardLoja() {
  const loja = Number(useParams().loja);
  const { data, error } = useDashboardLoja(loja);
  if (error) return <div className="alerta-erro">{mensagemDeErro(error, "Não foi possível carregar.")}</div>;
  if (!data) return <p className="ajuda">Carregando…</p>;
  return (
    <div className="pagina-loja">
      <div className="numeros">
        {(
          [
            ["Pedidos abertos", data.abertos, ""],
            ["Aguardando produção", data.aguardando_producao, ""],
            ["Parc. reservados", data.parcialmente_reservados, ""],
            ["Em picking", data.em_picking, ""],
            ["Aguardando NF", data.aguardando_nf, ""],
            ["Pronto p/ coleta", data.pronto_coleta, "positivo"],
            ["Finalizados (mês)", data.finalizados_mes, ""],
            ["Urgentes", data.urgentes, data.urgentes ? "alerta" : ""],
          ] as const
        ).map(([rotulo, valor, classe]) => (
          <div key={rotulo} className={`cartao ${classe}`}>
            <strong>{valor}</strong>
            <span>{rotulo}</span>
          </div>
        ))}
      </div>
      <section className="cartao bloco">
        <h2>Últimos pedidos</h2>
        <TabelaPedidos pedidos={data.ultimos} loja={loja} />
      </section>
    </div>
  );
}

export function TabelaPedidos({ pedidos, loja }: { pedidos: ResumoPedido[]; loja: number }) {
  return (
    <div className="tabela-rolagem">
      <table className="tabela">
        <thead>
          <tr>
            <th>Pedido</th>
            <th>Status</th>
            <th className="numero">Peças</th>
            <th className="numero">Reservadas</th>
            <th className="numero">Pendentes</th>
            <th>Entregar até</th>
            <th>Criado</th>
          </tr>
        </thead>
        <tbody>
          {pedidos.length === 0 && (
            <tr>
              <td className="vazio" colSpan={7}>
                Nenhum pedido.
              </td>
            </tr>
          )}
          {pedidos.map((p) => (
            <tr key={p.id}>
              <td>
                <Link to={`/lojas/${loja}/pedidos/${p.id}`}>{p.codigo}</Link>
                {p.tipo === "personalizado" && <span className="etiqueta destaque">personalizado</span>}
                {p.urgente && <span className="etiqueta perigo">urgente</span>}
                {p.observacao && <small>{p.observacao}</small>}
              </td>
              <td>
                <span className={`etiqueta ${CLASSE_STATUS[p.status] ?? ""}`}>{p.status_rotulo}</span>
              </td>
              <td className="numero">{p.pecas ?? "—"}</td>
              <td className="numero">{p.reservadas || ""}</td>
              <td className="numero">{p.pendentes || ""}</td>
              <td>{dataCurta(p.data_limite)}</td>
              <td>
                {dataCurta(p.criado_em)}
                <small>{p.criado_por}</small>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
