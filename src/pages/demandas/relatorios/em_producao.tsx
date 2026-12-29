import { mensagemDeErro } from "@/shared";
import { useDeferredValue, useState } from "react";
import { Link } from "react-router";

import { Busca } from "@/components/busca/busca";

import { dataCurta } from "../demandas_api";
import { useOpsEmProducao, type OpEmProducao } from "./relatorios_api";

import "./relatorios.css";

const CLASSE: Record<OpEmProducao["status"], string> = {
  gerada: "neutra",
  em_producao: "",
  produzida: "sucesso",
};

/** Produção › Demandas › Relatórios → Pedidos em produção: as OPs abertas, onde estão e o que falta entrar. */
export function EmProducao() {
  const { data, error, isPending, isFetching } = useOpsEmProducao();
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState("");
  const [destino, setDestino] = useState("");
  const termo = useDeferredValue(busca.trim().toUpperCase());
  const ops = (data?.ops ?? []).filter(
    (op) =>
      (!status || op.status === status) &&
      (!destino || op.destino === destino) &&
      (!termo ||
        op.codigo.toUpperCase().includes(termo) ||
        op.referencia.toUpperCase().includes(termo) ||
        op.descricao.toUpperCase().includes(termo) ||
        op.faccoes.some((f) => f.toUpperCase().includes(termo)) ||
        op.skus.some((s) => s.codigo.toUpperCase().includes(termo))),
  );
  const t = data?.totais;

  return (
    <div className="pagina-necessidade">
      {t && (
        <div className="numeros">
          {(
            [
              ["OPs abertas", t.ops, ""],
              ["Peças", t.pecas, "destaque"],
              ["SKUs distintos", t.skus, ""],
              ["Aguardando (geradas)", t.geradas, ""],
              ["Em produção", t.em_producao, ""],
              ["Produzidas (conferência)", t.produzidas, ""],
            ] as const
          ).map(([rotulo, valor, classe]) => (
            <div key={rotulo} className={`cartao ${classe}`}>
              <strong>{valor}</strong>
              <span>{rotulo}</span>
            </div>
          ))}
        </div>
      )}

      <div className="filtros">
        <Busca valor={busca} aoMudar={setBusca} placeholder="OP, referência, SKU ou facção" />
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Todos os status</option>
          <option value="gerada">Gerada (aguardando)</option>
          <option value="em_producao">Em produção</option>
          <option value="produzida">Produzida</option>
        </select>
        <select aria-label="Destino" value={destino} onChange={(e) => setDestino(e.target.value)}>
          <option value="">Interno e outsourcing</option>
          <option value="interno">Interno</option>
          <option value="outsourcing">Outsourcing</option>
        </select>
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar as OPs.")}
        </div>
      )}

      <div className={`cartao tabela-rolagem${isFetching ? " atualizando" : ""}`}>
        <table className="tabela">
          <thead>
            <tr>
              <th>OP</th>
              <th>Referência</th>
              <th>SKUs</th>
              <th className="numero">Peças</th>
              <th className="numero">Falta entrar</th>
              <th>Status</th>
              <th>Destino / etapa</th>
              <th>Facção</th>
              <th className="numero" title="Peças desses SKUs que os pedidos das lojas esperam">
                Pedidos lojas
              </th>
              <th>Criada</th>
            </tr>
          </thead>
          <tbody>
            {ops.length === 0 && (
              <tr>
                <td className="vazio" colSpan={10}>
                  {isPending ? "Carregando…" : "Nenhuma OP aberta."}
                </td>
              </tr>
            )}
            {ops.map((op) => (
              <tr key={op.id}>
                <td>
                  <Link to={`/pcp/ops/${op.id}`}>{op.codigo}</Link>
                </td>
                <td>
                  {op.referencia}
                  <small>{op.descricao}</small>
                </td>
                <td>
                  {op.skus.length === 1 ? (
                    <>
                      {op.skus[0].codigo}
                      <small>{[op.skus[0].cor, op.skus[0].tamanho].filter(Boolean).join(" · ")}</small>
                    </>
                  ) : (
                    <span title={op.skus.map((s) => `${s.codigo} × ${s.quantidade}`).join("\n")}>
                      {op.skus.length} SKUs
                      <small>{op.skus.map((s) => s.tamanho ?? s.codigo).join(" · ")}</small>
                    </span>
                  )}
                </td>
                <td className="numero">{op.pecas}</td>
                <td className="numero destaque">{op.falta_entrar}</td>
                <td>
                  <span className={`etiqueta ${CLASSE[op.status]}`}>{op.status_rotulo}</span>
                </td>
                <td>
                  {op.destino_rotulo}
                  {op.etapa && <small>{op.etapa}</small>}
                </td>
                <td>{op.faccoes.join(", ") || "—"}</td>
                <td className="numero">{op.pedidos_lojas || ""}</td>
                <td>{dataCurta(op.criada_em)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
