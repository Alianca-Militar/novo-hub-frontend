import { mensagemDeErro } from "@/shared";
import { useState } from "react";

import { dataHora } from "../ordens_producao/ordens_producao_api";
import {
  hoje,
  horas,
  useProdutividadeEmbalagem,
  useProdutividadeProducao,
  type ProdutividadeEmbalagem,
} from "./produtividade_api";

import "./produtividade.css";

const hora = (iso: string) =>
  new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const diaMes = (iso: string) => iso.slice(8, 10) + "/" + iso.slice(5, 7);
const porHora = (valor: number | null) => (valor === null ? "—" : valor.toLocaleString("pt-BR"));

/**
 * PCP → Produtividade: produção interna por célula (apontamento hora a hora), outsourcing por facção (envios
 * que voltaram) e embalagem por pessoa (bipagens de EAN). Peças por hora usa só o tempo útil (sem as pausas).
 */
export function Produtividade() {
  const [de, setDe] = useState(hoje);
  const [ate, setAte] = useState(hoje);
  const producao = useProdutividadeProducao(de, ate);
  const embalagem = useProdutividadeEmbalagem(de, ate);
  const interna = producao.data?.interna;

  return (
    <div className="pagina-produtividade">
      <div className="filtros">
        <label>
          De{" "}
          <input
            type="date"
            value={de}
            max={hoje()}
            onChange={(e) => e.target.value && setDe(e.target.value)}
          />
        </label>
        <label>
          Até{" "}
          <input
            type="date"
            value={ate}
            max={hoje()}
            onChange={(e) => e.target.value && setAte(e.target.value)}
          />
        </label>
      </div>

      {(producao.error || embalagem.error) && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(producao.error ?? embalagem.error, "Não foi possível calcular a produtividade.")}
        </div>
      )}

      {interna && (
        <div className="indicadores">
          <div className="cartao indicador">
            <span>Produção interna</span>
            <strong>{porHora(interna.pecas_hora)}</strong>
            <small>
              peças/hora · {interna.pecas} peças em {horas(interna.minutos)} úteis
            </small>
          </div>
          <div className="cartao indicador">
            <span>Outsourcing</span>
            <strong>{producao.data?.outsourcing.boas ?? 0}</strong>
            <small>peças boas que voltaram das facções</small>
          </div>
          {embalagem.data && (
            <div className="cartao indicador">
              <span>Embalagem</span>
              <strong>{porHora(embalagem.data.pecas_hora)}</strong>
              <small>
                peças/hora · {embalagem.data.pecas} peças em {horas(embalagem.data.minutos)}
              </small>
            </div>
          )}
        </div>
      )}

      <section className={`cartao bloco${producao.isFetching ? " atualizando" : ""}`}>
        <h2>Produção interna por célula</h2>
        <p className="ajuda">
          Peças lançadas no apontamento por hora ÷ minutos úteis das faixas lançadas. Pendentes: faixas que já
          terminaram sem lançamento.
        </p>
        <div className="tabela-rolagem">
          <table className="tabela">
            <thead>
              <tr>
                <th>Célula</th>
                <th className="numero">Peças</th>
                <th className="numero">Tempo útil</th>
                <th className="numero">Peças/hora</th>
                <th className="numero">Faixas</th>
                <th className="numero">Pendentes</th>
                <th>Por referência</th>
              </tr>
            </thead>
            <tbody>
              {interna?.celulas.length === 0 && (
                <tr>
                  <td className="vazio" colSpan={7}>
                    Nenhuma célula com apontamento no período.
                  </td>
                </tr>
              )}
              {interna?.celulas.map((c) => (
                <tr key={c.id}>
                  <td className="codigo">{c.nome}</td>
                  <td className="numero">{c.pecas}</td>
                  <td className="numero">{horas(c.minutos)}</td>
                  <td className="numero destaque">{porHora(c.pecas_hora)}</td>
                  <td className="numero">{c.faixas}</td>
                  <td className={`numero${c.pendentes ? " alerta" : ""}`}>{c.pendentes}</td>
                  <td>{c.referencias.map((r) => `${r.codigo}: ${r.pecas}`).join(" · ") || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="cartao bloco">
        <h2>Outsourcing por facção</h2>
        <p className="ajuda">Envios cujo retorno foi fechado na embalagem no período.</p>
        <div className="tabela-rolagem">
          <table className="tabela">
            <thead>
              <tr>
                <th>Facção</th>
                <th className="numero">Envios</th>
                <th className="numero">Peças boas</th>
                <th className="numero">Dias na facção (média)</th>
              </tr>
            </thead>
            <tbody>
              {producao.data?.outsourcing.faccoes.length === 0 && (
                <tr>
                  <td className="vazio" colSpan={4}>
                    Nenhum envio voltou no período.
                  </td>
                </tr>
              )}
              {producao.data?.outsourcing.faccoes.map((f) => (
                <tr key={f.id}>
                  <td className="codigo">{f.nome}</td>
                  <td className="numero">{f.envios}</td>
                  <td className="numero">{f.boas}</td>
                  <td className="numero">{f.dias_medio?.toLocaleString("pt-BR") ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {embalagem.data && <Embalagem dados={embalagem.data} atualizando={embalagem.isFetching} />}
    </div>
  );
}

function Embalagem({ dados, atualizando }: { dados: ProdutividadeEmbalagem; atualizando: boolean }) {
  const umDia = dados.de === dados.ate;
  return (
    <section className={`cartao bloco${atualizando ? " atualizando" : ""}`}>
      <h2>Embalagem por pessoa</h2>
      <p className="ajuda">
        Peças bipadas (EAN) ÷ tempo trabalhado em cada dia (da 1ª à última bipagem, sem as pausas da grade).
        Conjunto: cada bipagem conta um conjunto.
      </p>
      <div className="tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>Pessoa</th>
              <th className="numero">Peças</th>
              <th className="numero">Tempo</th>
              <th className="numero">Peças/hora</th>
              <th>{umDia ? "Primeira / última bipagem" : "Por dia"}</th>
            </tr>
          </thead>
          <tbody>
            {dados.pessoas.length === 0 && (
              <tr>
                <td className="vazio" colSpan={5}>
                  Nenhuma peça embalada no período.
                </td>
              </tr>
            )}
            {dados.pessoas.map((p) => (
              <tr key={p.id}>
                <td className="codigo">{p.nome ?? "—"}</td>
                <td className="numero">{p.pecas}</td>
                <td className="numero">{horas(p.minutos)}</td>
                <td className="numero destaque">{porHora(p.pecas_hora)}</td>
                <td>
                  {umDia && p.dias[0]
                    ? `${hora(p.dias[0].primeira)} → ${hora(p.dias[0].ultima)}`
                    : p.dias
                        .map((d) => `${diaMes(d.data)}: ${d.pecas} (${porHora(d.pecas_hora)}/h)`)
                        .join(" · ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {dados.por_faixa && dados.pessoas.length > 0 && (
        <>
          <h3>Por faixa ({dataHora(`${dados.de}T12:00:00`).slice(0, 10)})</h3>
          <div className="tabela-rolagem">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Faixa</th>
                  {dados.pessoas.map((p) => (
                    <th key={p.id} className="numero">
                      {p.nome ?? "—"}
                    </th>
                  ))}
                  <th className="numero">Total</th>
                </tr>
              </thead>
              <tbody>
                {dados.por_faixa.map((f) => (
                  <tr key={f.inicio}>
                    <td className="hora">
                      {f.inicio}–{f.fim}
                    </td>
                    {dados.pessoas.map((p) => (
                      <td key={p.id} className="numero">
                        {f.pessoas[String(p.id)] || ""}
                      </td>
                    ))}
                    <td className="numero destaque">{f.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
