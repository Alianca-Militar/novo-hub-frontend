import { mensagemDeErro } from "@/shared";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { usePermissao } from "@/auth/use_permissao";

import { CLASSE_STATUS_SC, dataHora, decisao, reais, useSolicitacoes, type ResumoSC } from "./compras_api";

import "../lojas_paginas.css";
import "./compras.css";

/** Loja › Solicitação de Compra: as SCs da loja (fornecedor do SAP, itens do catálogo PR) e o status. */
export function SolicitacoesCompra() {
  const loja = Number(useParams().loja);
  const [status, setStatus] = useState("");
  const { data, error, isPending } = useSolicitacoes(loja, status);
  const pode = usePermissao("lojas");

  return (
    <div className="pagina-loja pagina-compras">
      <div className="filtros">
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Todas</option>
          <option value="pendente">Pendentes de aprovação</option>
          <option value="aprovada">Aprovadas</option>
          <option value="reprovada">Reprovadas</option>
          <option value="cancelada">Canceladas</option>
          <option value="concluida">Concluídas</option>
        </select>
        {pode("criar") && (
          <Link to={`/lojas/${loja}/compras/nova`} className="botao botao-primario direita">
            <Plus size={16} /> Nova solicitação
          </Link>
        )}
      </div>
      {error && <div className="alerta-erro">{mensagemDeErro(error, "Não foi possível carregar.")}</div>}
      <div className="cartao tabela-rolagem">
        <TabelaSC
          lista={data ?? []}
          carregando={isPending}
          link={(sc) => `/lojas/${loja}/compras/${sc.id}`}
        />
      </div>
    </div>
  );
}

export function TabelaSC({
  lista,
  carregando,
  link,
  mostrarLoja = false,
}: {
  lista: ResumoSC[];
  carregando: boolean;
  link: (sc: ResumoSC) => string;
  mostrarLoja?: boolean;
}) {
  const navegar = useNavigate();
  return (
    <table className="tabela">
      <thead>
        <tr>
          <th>Código</th>
          {mostrarLoja && <th>Loja</th>}
          <th>Fornecedor</th>
          <th className="numero">Itens</th>
          <th className="numero">Valor</th>
          <th>Status</th>
          <th>Decisão</th>
        </tr>
      </thead>
      <tbody>
        {lista.length === 0 && (
          <tr>
            <td className="vazio" colSpan={mostrarLoja ? 7 : 6}>
              {carregando ? "Carregando…" : "Nenhuma solicitação."}
            </td>
          </tr>
        )}
        {lista.map((sc) => (
          <tr key={sc.id} className="clicavel" onClick={() => navegar(link(sc))}>
            <td>
              <strong>{sc.codigo}</strong>
            </td>
            {mostrarLoja && <td>{sc.loja.nome}</td>}
            <td>
              {sc.fornecedor.nome}
              <small>
                por {sc.criado_por ?? "—"} · {dataHora(sc.criado_em)}
              </small>
            </td>
            <td className="numero">{sc.itens}</td>
            <td className="numero">{reais(sc.valor_total)}</td>
            <td>
              <span className={`etiqueta ${CLASSE_STATUS_SC[sc.status]}`}>{sc.status_rotulo}</span>
            </td>
            <td>
              {decisao(sc)}
              {sc.motivo_reprovacao && <small>{sc.motivo_reprovacao}</small>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
