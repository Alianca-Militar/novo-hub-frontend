import { mensagemDeErro } from "@/shared";
import { useState } from "react";
import { Link } from "react-router";

import { hoje } from "../produtividade/produtividade_api";
import { duracao, useRelatorioTempos, type Medida, type SituacaoOps } from "./tempos_api";

import "./tempos.css";

function diasAtras(dias: number) {
  const data = new Date();
  data.setDate(data.getDate() - dias);
  return data.toLocaleDateString("sv-SE");
}

/**
 * PCP → Tempos: quanto cada OP ficou em cada etapa (setor trabalhando) e em cada fila (esperando nos estoques),
 * calculado pelos horários das bipagens. Ajuda a achar onde a produção trava.
 */
export function Tempos() {
  const [de, setDe] = useState(() => diasAtras(30));
  const [ate, setAte] = useState(hoje);
  const [situacao, setSituacao] = useState<SituacaoOps>("todas");
  const { data, error, isFetching } = useRelatorioTempos(de, ate, situacao);
  const maiorMedia = Math.max(1, ...(data?.resumo.map((r) => r.media ?? 0) ?? []));

  return (
    <div className="pagina-tempos">
      <div className="filtros">
        <label>
          OPs criadas de{" "}
          <input type="date" value={de} max={ate} onChange={(e) => e.target.value && setDe(e.target.value)} />
        </label>
        <label>
          até{" "}
          <input
            type="date"
            value={ate}
            max={hoje()}
            onChange={(e) => e.target.value && setAte(e.target.value)}
          />
        </label>
        <select
          aria-label="Situação das OPs"
          value={situacao}
          onChange={(e) => setSituacao(e.target.value as SituacaoOps)}
        >
          <option value="todas">Todas as OPs</option>
          <option value="andamento">Em andamento</option>
          <option value="finalizadas">Finalizadas</option>
        </select>
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível calcular os tempos.")}
        </div>
      )}

      {data && (
        <section className={`cartao bloco${isFetching ? " atualizando" : ""}`}>
          <h2>Tempo médio por etapa</h2>
          <p className="ajuda">
            Média das OPs que já passaram pela etapa (tempo corrido, de relógio).{" "}
            <span className="marca fila" /> Fila: esperando nos estoques. <span className="marca etapa" />{" "}
            Etapa: o setor trabalhando. Estoque 1, Preparação e Estoque 2 são a média dos pacotes da OP.
          </p>
          <div className="tabela-rolagem">
            <table className="tabela resumo">
              <thead>
                <tr>
                  <th>Etapa</th>
                  <th className="barra-col" aria-label="Gráfico" />
                  <th className="numero">Média</th>
                  <th className="numero">Maior</th>
                  <th className="numero">OPs</th>
                  <th className="numero">Nela agora</th>
                </tr>
              </thead>
              <tbody>
                {data.resumo.map((r) => (
                  <tr key={r.chave}>
                    <td className={`nome-etapa ${r.fila ? "fila" : "etapa"}`}>{r.nome}</td>
                    <td className="barra-col">
                      {r.media !== null && (
                        <span
                          className={`barra ${r.fila ? "fila" : "etapa"}`}
                          style={{ width: `${Math.max(2, (r.media / maiorMedia) * 100)}%` }}
                        />
                      )}
                    </td>
                    <td className="numero destaque">{r.media === null ? "—" : duracao(r.media)}</td>
                    <td className="numero">
                      {r.maior ? (
                        <>
                          {duracao(r.maior.minutos)} <small>({r.maior.op})</small>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="numero">{r.ops}</td>
                    <td className="numero">{r.andamento || ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {data && (
        <section className={`cartao bloco${isFetching ? " atualizando" : ""}`}>
          <h2>Por OP</h2>
          <p className="ajuda">
            Em itálico: etapa em andamento (conta até agora). Vazio: a OP ainda não chegou na etapa.
          </p>
          <div className="tabela-rolagem">
            <table className="tabela ops">
              <thead>
                <tr>
                  <th>OP</th>
                  {data.etapas.map((e) => (
                    <th key={e.chave} className={`numero ${e.fila ? "fila" : "etapa"}`}>
                      {e.nome}
                    </th>
                  ))}
                  <th className="numero">Total</th>
                </tr>
              </thead>
              <tbody>
                {data.ops.length === 0 && (
                  <tr>
                    <td className="vazio" colSpan={data.etapas.length + 2}>
                      Nenhuma OP criada no período.
                    </td>
                  </tr>
                )}
                {data.ops.map((op) => (
                  <tr key={op.id}>
                    <td>
                      <Link to={`/pcp/ops/${op.id}`} className="codigo">
                        {op.codigo}
                      </Link>
                      <small className="detalhe">
                        {op.referencia} · {op.status_rotulo}
                        {op.destino === "outsourcing" ? " · facção" : ""}
                      </small>
                    </td>
                    {data.etapas.map((e) => (
                      <Celula key={e.chave} medida={op.etapas[e.chave]} />
                    ))}
                    <Celula medida={op.total} forte />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

function Celula({ medida, forte }: { medida: Medida | null; forte?: boolean }) {
  if (!medida) return <td className="numero" />;
  return (
    <td className={`numero${medida.andamento ? " andamento" : ""}${forte ? " destaque" : ""}`}>
      {duracao(medida.minutos)}
    </td>
  );
}
