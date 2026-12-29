import { mensagemDeErro } from "@/shared";
import { ArrowLeft, Printer } from "lucide-react";
import { Link, useParams } from "react-router";

import { dataHora } from "@/pages/pcp/ordens_producao/ordens_producao_api";

import { dataCurta, nomeItem, usePedidoPcp } from "../demandas_api";

import "../demandas.css";

const n = (v: number) => v || "—";

/** Produção › Demandas › pedido: o pedido da loja visto pelo PCP (o que falta, o que está em produção, histórico). */
export function PedidoDemanda() {
  const id = Number(useParams().id);
  const { data: p, error } = usePedidoPcp(id);
  if (error) return <div className="alerta-erro">{mensagemDeErro(error, "Não foi possível carregar.")}</div>;
  if (!p) return <p className="ajuda">Carregando…</p>;

  return (
    <div className="pagina-demandas-lojas">
      <div className="cabecalho-bordado">
        <Link to="/demandas/demandas" className="botao-link">
          <ArrowLeft size={16} /> Voltar
        </Link>
        <h2>
          Pedido {p.codigo}
          <span className="etiqueta">{p.status_rotulo}</span>
          {p.urgente && <span className="etiqueta perigo">urgente</span>}
          {p.tipo === "personalizado" && <span className="etiqueta destaque">personalizado</span>}
        </h2>
        <Link to={`/demandas/pedidos/${id}/imprimir`} className="botao botao-primario empurra">
          <Printer size={16} /> Imprimir
        </Link>
      </div>

      <dl className="cartao dados-pedido">
        <div>
          <dt>Loja</dt>
          <dd>{p.loja.nome}</dd>
        </div>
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
          <dt>Atendido / pedido</dt>
          <dd>
            {p.totais.atendida} / {p.totais.quantidade}
            {p.totais.falta > 0 && ` · faltam ${p.totais.falta}`}
          </dd>
        </div>
        {p.observacao && (
          <div className="largo">
            <dt>Observação</dt>
            <dd>{p.observacao}</dd>
          </div>
        )}
      </dl>

      <div className="cartao tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>Produto</th>
              <th>Tipo</th>
              <th className="numero">Pedida</th>
              <th className="numero">Reserv.</th>
              <th className="numero">Em picking</th>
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
                    {codigo}
                    <small>{nome}</small>
                    {i.observacao && <small className="obs">{i.observacao}</small>}
                    {i.camisas.map((c) => (
                      <small key={c.id}>
                        {c.texto} × {c.quantidade}
                        {c.bordada ? " ✓" : ""}
                      </small>
                    ))}
                  </td>
                  <td>{i.tipo_rotulo}</td>
                  <td className="numero">{i.quantidade}</td>
                  <td className="numero">{n(i.reservada)}</td>
                  <td className="numero">{n(i.em_picking)}</td>
                  <td className="numero">{n(i.atendida)}</td>
                  <td className="numero destaque">{n(i.falta)}</td>
                  <td className="numero">{n(i.em_producao)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <section className="cartao bloco-historico">
        <h3>Histórico</h3>
        <ul>
          {p.historico.map((h, k) => (
            <li key={k}>
              <small>{dataHora(h.criado_em)}</small> {h.descricao}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
