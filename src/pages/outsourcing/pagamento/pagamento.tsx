import { mensagemDeErro } from "@/shared";
import { Printer } from "lucide-react";
import { useState } from "react";

import { dataHora, useFaccionistasOp } from "@/pages/pcp/ordens_producao/ordens_producao_api";

import { reais, usePagamento } from "../outsourcing_api";

import "../outsourcing.css";

function inicioDoMes() {
  const hoje = new Date();
  return new Date(hoje.getFullYear(), hoje.getMonth(), 1).toLocaleDateString("sv-SE");
}

/** Produção › Outsourcing › Pagamento das facções: envios que voltaram no período, peças boas × valor por peça. */
export function Pagamento() {
  const [de, setDe] = useState(inicioDoMes);
  const [ate, setAte] = useState(() => new Date().toLocaleDateString("sv-SE"));
  const [faccionista, setFaccionista] = useState("");
  const { data: faccionistas } = useFaccionistasOp();
  const { data, isPending, isFetching, error } = usePagamento(de, ate, faccionista);

  return (
    <div className="pagina-faccoes">
      <p className="ajuda">
        Envios que voltaram no período (data do fechamento do retorno na embalagem). Paga as peças boas (as
        que foram embaladas); as perdas (defeito, falta…) não entram.
      </p>
      <div className="filtros">
        <label>
          De <input type="date" value={de} onChange={(e) => setDe(e.target.value)} />
        </label>
        <label>
          Até <input type="date" value={ate} onChange={(e) => setAte(e.target.value)} />
        </label>
        <select aria-label="Facção" value={faccionista} onChange={(e) => setFaccionista(e.target.value)}>
          <option value="">Todas as facções</option>
          {faccionistas?.map((f) => (
            <option key={f.id} value={f.id}>
              {f.nome}
            </option>
          ))}
        </select>
        <button className="botao botao-secundario" onClick={() => window.print()}>
          <Printer size={16} />
          Imprimir
        </button>
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar o pagamento.")}
        </div>
      )}
      {isPending && <p className="ajuda">Carregando…</p>}
      {data && data.faccoes.length === 0 && (
        <p className="cartao vazio-pagamento">Nenhum envio voltou nesse período.</p>
      )}

      <div className={`pagamento${isFetching ? " atualizando" : ""}`}>
        {data?.faccoes.map((grupo) => (
          <section key={grupo.faccionista.id} className="cartao faccao">
            <h3>
              {grupo.faccionista.nome}
              <span>
                {grupo.boas} peças boas · <strong>{reais(grupo.valor)}</strong>
              </span>
            </h3>
            <div className="tabela-rolagem">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Envio</th>
                    <th>OP</th>
                    <th>Referência</th>
                    <th>Tipo</th>
                    <th>Retorno</th>
                    <th className="numero">Enviadas</th>
                    <th className="numero">Boas</th>
                    <th>Perdas</th>
                    <th className="numero">R$/peça</th>
                    <th className="numero">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {grupo.envios.map((envio) => (
                    <tr key={envio.id}>
                      <td className="codigo">{envio.codigo}</td>
                      <td>{envio.op?.codigo ?? "—"}</td>
                      <td title={envio.referencia?.descricao}>{envio.referencia?.codigo ?? "—"}</td>
                      <td>{envio.tipo_peca || "—"}</td>
                      <td className="datas">{dataHora(envio.retornado_em)}</td>
                      <td className="numero">{envio.enviadas}</td>
                      <td className="numero">
                        {envio.conjunto ? <span title="Conjunto: conferir manualmente">—</span> : envio.boas}
                      </td>
                      <td>
                        {envio.perdas.length
                          ? envio.perdas.map((p) => `${p.rotulo} ${p.quantidade}`).join(", ")
                          : "—"}
                      </td>
                      <td className="numero">{reais(envio.valor_unitario)}</td>
                      <td className="numero">{reais(envio.valor)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={5}>Total da facção</td>
                    <td className="numero">{grupo.enviadas}</td>
                    <td className="numero">{grupo.boas}</td>
                    <td>{grupo.perdas ? `${grupo.perdas} perdidas` : "—"}</td>
                    <td />
                    <td className="numero">{reais(grupo.valor)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        ))}
        {data && data.faccoes.length > 0 && (
          <p className="total-geral">
            Total do período: {data.total.boas} peças boas · <strong>{reais(data.total.valor)}</strong>
          </p>
        )}
      </div>
    </div>
  );
}
