import { mensagemDeErro } from "@/shared";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";

import { dataHora, reais } from "../compras/compras_api";
import { useConferencias } from "./conferencia_api";

import "../lojas_paginas.css";
import "../compras/compras.css";

/** Loja › Conferência de compras: as solicitações aprovadas esperando a mercadoria (e as já concluídas). */
export function ConferenciasCompra() {
  const loja = Number(useParams().loja);
  const [situacao, setSituacao] = useState<"abertas" | "concluidas">("abertas");
  const { data, error, isPending } = useConferencias(loja, situacao);
  const navegar = useNavigate();
  return (
    <div className="pagina-loja pagina-compras">
      <div className="filtros">
        <select
          aria-label="Situação"
          value={situacao}
          onChange={(e) => setSituacao(e.target.value as "abertas" | "concluidas")}
        >
          <option value="abertas">Aguardando / em conferência</option>
          <option value="concluidas">Concluídas</option>
        </select>
        <p className="ajuda">
          As solicitações aprovadas caem aqui. Quando a mercadoria chegar, bipe a chave do DANFE e confira os
          itens.
        </p>
      </div>
      {error && <div className="alerta-erro">{mensagemDeErro(error, "Não foi possível carregar.")}</div>}
      <div className="cartao tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>Solicitação</th>
              <th>Fornecedor</th>
              <th className="numero">Valor</th>
              <th>Aprovada em</th>
              <th>Notas</th>
            </tr>
          </thead>
          <tbody>
            {(data?.length ?? 0) === 0 && (
              <tr>
                <td className="vazio" colSpan={5}>
                  {isPending ? "Carregando…" : "Nenhuma solicitação."}
                </td>
              </tr>
            )}
            {data?.map((sc) => (
              <tr
                key={sc.id}
                className="clicavel"
                onClick={() => navegar(`/lojas/${loja}/conferencia/${sc.id}`)}
              >
                <td>
                  <strong>{sc.codigo}</strong>
                </td>
                <td>
                  {sc.fornecedor.nome}
                  <small>{sc.fornecedor.documento}</small>
                </td>
                <td className="numero">{reais(sc.valor_total)}</td>
                <td>{dataHora(sc.decidido_em)}</td>
                <td>
                  {sc.notas === 0 ? (
                    <span className="etiqueta neutra">aguardando mercadoria</span>
                  ) : (
                    <span className={`etiqueta ${sc.notas_conferidas === sc.notas ? "sucesso" : "destaque"}`}>
                      {sc.notas_conferidas}/{sc.notas} conferida(s)
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
