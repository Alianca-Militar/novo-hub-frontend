import { mensagemDeErro } from "@/shared";
import { useState } from "react";
import { useNavigate } from "react-router";

import { CLASSE_NF, dataHora } from "@/pages/estoque/estoque_api";

import { useNfs, type SituacaoNf } from "../financeiro_api";

/** Financeiro › NF pendentes: cargas concluídas no Estoque. Abre a carga para liberar a NF ou devolver. */
export function NfsPendentes() {
  const [situacao, setSituacao] = useState<SituacaoNf>("pendente");
  const { data, error, isPending } = useNfs(situacao);
  const navegar = useNavigate();
  return (
    <div className="lista-nf">
      <div className="filtros">
        <select
          aria-label="Situação"
          value={situacao}
          onChange={(e) => setSituacao(e.target.value as SituacaoNf)}
        >
          <option value="pendente">NF pendente</option>
          <option value="devolvida">Devolvidas para ajuste</option>
          <option value="liberada">NF liberada</option>
          <option value="todas">Todas</option>
        </select>
      </div>
      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar.")}
        </div>
      )}
      <div className="cartao tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>Carga</th>
              <th>Loja</th>
              <th>Situação</th>
              <th className="numero">Peças</th>
              <th>Transportadora</th>
              <th className="numero">Volumes</th>
              <th>Conferida</th>
            </tr>
          </thead>
          <tbody>
            {(data?.length ?? 0) === 0 && (
              <tr>
                <td className="vazio" colSpan={7}>
                  {isPending ? "Carregando…" : "Nenhuma carga."}
                </td>
              </tr>
            )}
            {data?.map((c) => (
              <tr key={c.id} className="clicavel" onClick={() => navegar(`/financeiro/nf/${c.id}`)}>
                <td>
                  <strong>{c.codigo}</strong>
                  <small>{c.observacao}</small>
                </td>
                <td>
                  {c.loja?.nome}
                  <small>{c.loja?.cnpj}</small>
                </td>
                <td>
                  {c.nf_status && (
                    <span className={`etiqueta ${CLASSE_NF[c.nf_status]}`}>{c.nf_status_rotulo}</span>
                  )}
                  {c.nf_numero && <small>NF {c.nf_numero}</small>}
                </td>
                <td className="numero">{c.pecas}</td>
                <td>{c.transportadora}</td>
                <td className="numero">{c.volumes}</td>
                <td>
                  {dataHora(c.concluido_em)}
                  <small>{c.concluido_por}</small>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
