import { mensagemDeErro } from "@/shared";
import { Link } from "react-router";

import { duracao } from "../tempos/tempos_api";
import { useDashboardPcp } from "./dashboard_api";

import "./dashboard.css";

/**
 * Produção › PCP › Dashboard: OCs e OPs em andamento, onde estão as peças (por etapa), as OPs paradas há mais
 * tempo e a produção do dia.
 */
export function DashboardPcp() {
  const { data, error, isPending } = useDashboardPcp();

  if (error) {
    return (
      <div className="alerta-erro" role="alert">
        {mensagemDeErro(error, "Não foi possível carregar o dashboard.")}
      </div>
    );
  }
  if (isPending || !data) return <p className="ajuda">Carregando…</p>;

  const opsAndamento = data.ops.gerada + data.ops.em_producao + data.ops.produzida;
  const maiorEtapa = Math.max(1, ...data.por_etapa.map((e) => e.pecas));

  return (
    <div className="pagina-dashboard-pcp">
      <div className="numeros">
        <Link to="/pcp/ocs" className="cartao">
          <span>OCs para cortar</span>
          <strong>{data.ocs.aberta + data.ocs.em_corte}</strong>
          <small>
            {data.ocs.aberta} aguardando · {data.ocs.em_corte} em corte
          </small>
        </Link>
        <Link to="/pcp/ops" className="cartao">
          <span>OPs em andamento</span>
          <strong>{opsAndamento}</strong>
          <small>{data.pecas_em_producao} peças</small>
        </Link>
        <Link to="/pcp/apontamentos" className="cartao">
          <span>Produzidas hoje</span>
          <strong>{data.produzidas_hoje}</strong>
          <small>apontamento hora a hora</small>
        </Link>
        <div className="cartao">
          <span>Entradas no estoque hoje</span>
          <strong>{data.entradas_hoje}</strong>
          <small>recebidas na Expedição</small>
        </div>
      </div>

      <div className="colunas">
        <section className="cartao bloco">
          <h2>Peças por etapa</h2>
          {data.por_etapa.length === 0 && <p className="ajuda">Nenhuma OP em andamento.</p>}
          <ul className="etapas">
            {data.por_etapa.map((e) => (
              <li key={e.etapa}>
                <span className="nome">{e.etapa}</span>
                <span className="barra">
                  <span style={{ width: `${Math.max(3, (e.pecas / maiorEtapa) * 100)}%` }} />
                </span>
                <span className="valor">
                  <strong>{e.pecas}</strong> pç · {e.ops} OP{e.ops > 1 ? "s" : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="cartao bloco">
          <h2>Paradas há mais tempo</h2>
          {data.paradas.length === 0 && <p className="ajuda">Nenhuma OP em andamento.</p>}
          <table className="tabela">
            <tbody>
              {data.paradas.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link to={`/pcp/ops/${p.id}`}>{p.codigo}</Link>
                    <small>
                      {p.referencia}
                      {p.destino === "outsourcing" ? " · facção" : ""}
                    </small>
                  </td>
                  <td>{p.etapa}</td>
                  <td className="numero">
                    <strong>{duracao(p.horas * 60)}</strong>
                    <small>{p.pecas} pç</small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <section className="cartao bloco">
        <h2>Últimas OCs</h2>
        <table className="tabela">
          <tbody>
            {data.ultimas_ocs.map((oc) => (
              <tr key={oc.id}>
                <td>
                  <Link to={`/pcp/ocs/${oc.id}`}>{oc.codigo}</Link>
                </td>
                <td>{oc.status_rotulo}</td>
                <td className="numero">{new Date(oc.criada_em).toLocaleDateString("pt-BR")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
