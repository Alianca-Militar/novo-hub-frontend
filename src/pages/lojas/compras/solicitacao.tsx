import { mensagemDeErro } from "@/shared";
import { ArrowLeft } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { Confirmacao } from "@/components/confirmacao/confirmacao";

import {
  CLASSE_STATUS_SC,
  dataHora,
  decisao,
  reais,
  useCancelarSolicitacao,
  useSolicitacao,
  type DetalheSC,
} from "./compras_api";

import "../lojas_paginas.css";
import "./compras.css";

/** Loja › Solicitação de compra: os dados, os itens, a decisão e o histórico; cancelar enquanto pendente. */
export function SolicitacaoCompraLoja() {
  const { loja, id } = useParams();
  const { data, error } = useSolicitacao(Number(id));
  const cancelar = useCancelarSolicitacao(Number(id));
  const pode = usePermissao("lojas");
  const [confirmar, setConfirmar] = useState(false);
  if (error) return <div className="alerta-erro">{mensagemDeErro(error, "Não foi possível carregar.")}</div>;
  if (!data) return <p className="ajuda">Carregando…</p>;
  return (
    <DetalheSolicitacao
      sc={data}
      voltar={`/lojas/${loja}/compras`}
      acoes={
        data.status === "pendente" &&
        pode("excluir") && (
          <button className="botao botao-secundario" onClick={() => setConfirmar(true)}>
            Cancelar solicitação
          </button>
        )
      }
    >
      <Confirmacao
        aberta={confirmar}
        titulo={`Cancelar ${data.codigo}?`}
        textoConfirmar="Cancelar solicitação"
        tipo="perigo"
        processando={cancelar.isPending}
        erro={cancelar.error ? mensagemDeErro(cancelar.error) : null}
        aoConfirmar={() => cancelar.mutate("", { onSuccess: () => setConfirmar(false) })}
        aoCancelar={() => setConfirmar(false)}
      >
        A solicitação sai da aprovação do Financeiro.
      </Confirmacao>
    </DetalheSolicitacao>
  );
}

/** A SC por dentro (usada pela loja e pelo Financeiro). */
export function DetalheSolicitacao({
  sc,
  voltar,
  acoes,
  children,
}: {
  sc: DetalheSC;
  voltar: string;
  acoes?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="pagina-loja pagina-compras">
      <Link to={voltar} className="voltar">
        <ArrowLeft size={16} /> Voltar
      </Link>
      <div className="cabecalho-sc">
        <h2>
          {sc.codigo} <span className={`etiqueta ${CLASSE_STATUS_SC[sc.status]}`}>{sc.status_rotulo}</span>
        </h2>
        <div className="acoes">{acoes}</div>
      </div>
      {sc.status === "reprovada" && <div className="alerta-erro">Reprovada: {sc.motivo_reprovacao}</div>}

      <dl className="cartao dados-sc">
        <div>
          <dt>Loja</dt>
          <dd>{sc.loja.nome}</dd>
        </div>
        <div className="largo">
          <dt>Fornecedor</dt>
          <dd>
            {sc.fornecedor.nome} {sc.fornecedor.documento && `· ${sc.fornecedor.documento}`}
          </dd>
        </div>
        <div>
          <dt>Contato</dt>
          <dd>{sc.contato}</dd>
        </div>
        <div>
          <dt>Condição de pagamento</dt>
          <dd>{sc.condicao_pagamento}</dd>
        </div>
        <div>
          <dt>Prazo de entrega</dt>
          <dd>{sc.prazo_entrega}</dd>
        </div>
        {sc.regime_tributacao && (
          <div>
            <dt>Regime de tributação</dt>
            <dd>{sc.regime_tributacao}</dd>
          </div>
        )}
        <div>
          <dt>Solicitado por</dt>
          <dd>
            {sc.criado_por ?? "—"} · {dataHora(sc.criado_em)}
          </dd>
        </div>
        <div>
          <dt>Decisão</dt>
          <dd>{decisao(sc)}</dd>
        </div>
        {sc.observacoes && (
          <div className="largo">
            <dt>Observações</dt>
            <dd>{sc.observacoes}</dd>
          </div>
        )}
      </dl>

      <div className="cartao tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>Item</th>
              <th className="numero">Qtd</th>
              <th className="numero">Preço un.</th>
              <th className="numero">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {sc.itens.map((i) => (
              <tr key={i.id}>
                <td>
                  <strong>{i.produto.codigo}</strong>
                  <small>{i.descricao}</small>
                </td>
                <td className="numero">{i.quantidade}</td>
                <td className="numero">{reais(i.preco_unitario)}</td>
                <td className="numero">{reais(i.subtotal)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3}>Total</td>
              <td className="numero">
                <strong>{reais(sc.valor_total)}</strong>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <section className="cartao bloco">
        <h3>Histórico</h3>
        <ul className="historico-sc">
          {sc.historico.map((h, k) => (
            <li key={k}>
              <small>{dataHora(h.criado_em)}</small> {h.descricao}
            </li>
          ))}
        </ul>
      </section>
      {children}
    </div>
  );
}
