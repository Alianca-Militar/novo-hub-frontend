import { mensagemDeErro } from "@/shared";
import { Link } from "react-router";

import { dataCurta, usePainel } from "../outsourcing_api";

import "./dashboard.css";

/** Produção › Outsourcing › Dashboard: o que está em cada facção agora, atrasados primeiro, e os retornos do mês. */
export function DashboardOutsourcing() {
  const { data, error, isPending } = usePainel();
  const hoje = new Date().toLocaleDateString("sv-SE");

  return (
    <div className="pagina-dashboard-outsourcing">
      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar o dashboard.")}
        </div>
      )}

      {data && (
        <div className="numeros">
          <div className="cartao">
            <span>Peças nas facções</span>
            <strong>{data.totais.pecas}</strong>
            <small>
              {data.totais.envios} envios em {data.totais.faccoes} facções
            </small>
          </div>
          <div className={`cartao${data.totais.atrasados ? " alerta" : ""}`}>
            <span>Envios atrasados</span>
            <strong>{data.totais.atrasados}</strong>
            <small>{data.totais.pecas_atrasadas} peças</small>
          </div>
          <div className="cartao">
            <span>Retornados no mês</span>
            <strong>{data.totais.retornados_mes}</strong>
            <small>{data.totais.boas_mes} peças boas</small>
          </div>
        </div>
      )}

      <div className="cartao tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>Facção</th>
              <th className="numero">Envios</th>
              <th className="numero">Peças lá</th>
              <th className="numero">Atrasados</th>
              <th>Próximo prazo</th>
              <th>Na facção desde</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {isPending && (
              <tr>
                <td className="vazio" colSpan={7}>
                  Carregando…
                </td>
              </tr>
            )}
            {data?.faccoes.length === 0 && (
              <tr>
                <td className="vazio" colSpan={7}>
                  Nenhum envio nas facções agora.
                </td>
              </tr>
            )}
            {data?.faccoes.map((f) => (
              <tr key={f.faccionista.id} className={f.atrasados ? "atrasada" : ""}>
                <td>
                  <Link to={`/outsourcing/faccionistas/${f.faccionista.id}`}>{f.faccionista.nome}</Link>
                  {f.retorno_parcial > 0 && <small>{f.retorno_parcial} voltando (parcial)</small>}
                </td>
                <td className="numero">{f.envios}</td>
                <td className="numero">
                  <strong>{f.pecas}</strong>
                </td>
                <td className="numero">
                  {f.atrasados > 0 && (
                    <span className="etiqueta perigo">
                      {f.atrasados} · {f.pecas_atrasadas} pç
                    </span>
                  )}
                </td>
                <td className={f.proximo_prazo && f.proximo_prazo < hoje ? "vencido" : ""}>
                  {f.proximo_prazo ? dataCurta(f.proximo_prazo) : "—"}
                </td>
                <td>{f.enviado_desde ? dataCurta(f.enviado_desde) : "—"}</td>
                <td className="acoes">
                  <Link to={`/outsourcing/envios?faccionista=${f.faccionista.id}`}>Ver envios</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
