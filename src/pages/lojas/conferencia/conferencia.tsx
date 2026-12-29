import { mensagemDeErro } from "@/shared";
import { ArrowLeft, Check, FileUp, ScanBarcode, Trash2, X } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { Confirmacao } from "@/components/confirmacao/confirmacao";

import { BuscarProduto } from "../compras/autocompletar";
import { CLASSE_STATUS_SC, dataHora, reais } from "../compras/compras_api";
import {
  ORIGEM,
  qtd,
  useAcaoConferencia,
  useConferencia,
  type ConferenciaSC,
  type ItemNota,
  type NotaConferencia,
} from "./conferencia_api";

import "../lojas_paginas.css";
import "../compras/compras.css";
import "./conferencia.css";

type Acao = ReturnType<typeof useAcaoConferencia>;
type ItemSC = ConferenciaSC["itens"][number];

/** Loja › Conferência de compras › SC: lançar as notas que chegaram, vincular os itens e finalizar. */
export function ConferenciaCompra() {
  const { loja, id } = useParams();
  const { data: sc, error } = useConferencia(Number(id));
  const acao = useAcaoConferencia(Number(id));
  const pode = usePermissao("lojas")("criar");
  const [finalizar, setFinalizar] = useState(false);

  if (error) return <div className="alerta-erro">{mensagemDeErro(error, "Não foi possível carregar.")}</div>;
  if (!sc) return <p className="ajuda">Carregando…</p>;
  const aberta = sc.status === "aprovada";
  const problemas = sc.divergencias.filter((d) => d.problemas.length);
  const podeFinalizar = aberta && sc.notas.length > 0 && sc.notas.every((n) => n.status === "conferida");
  // Itens do pedido que ainda não foram vinculados a nenhum item das notas (sugestão rápida no vínculo).
  const vinculados = new Set(sc.notas.flatMap((n) => n.itens.map((i) => i.produto?.id)));
  const pendentes = sc.itens.filter((i) => !vinculados.has(i.produto.id));

  return (
    <div className="pagina-loja pagina-compras pagina-conferencia">
      <Link to={`/lojas/${loja}/conferencia`} className="voltar">
        <ArrowLeft size={16} /> Voltar
      </Link>
      <div className="cabecalho-sc">
        <h2>
          {sc.codigo} <span className={`etiqueta ${CLASSE_STATUS_SC[sc.status]}`}>{sc.status_rotulo}</span>
        </h2>
        {pode && aberta && (
          <button
            className="botao botao-primario"
            disabled={!podeFinalizar}
            onClick={() => setFinalizar(true)}
          >
            <Check size={16} /> Finalizar recebimento
          </button>
        )}
      </div>
      <p className="ajuda">
        {sc.fornecedor.nome} {sc.fornecedor.documento && `· ${sc.fornecedor.documento}`} ·{" "}
        {reais(sc.valor_total)} · <Link to={`/lojas/${loja}/compras/${sc.id}`}>ver a solicitação</Link>
      </p>

      {acao.error && <div className="alerta-erro">{mensagemDeErro(acao.error)}</div>}
      {pode && aberta && <LancarNota sc={sc} acao={acao} />}

      {sc.notas.map((nota) => (
        <Nota key={nota.id} nota={nota} acao={acao} pode={pode && aberta} pendentes={pendentes} />
      ))}

      {sc.divergencias.length > 0 && (
        <section className="cartao bloco">
          <h3>Pedido × notas</h3>
          <div className="tabela-rolagem">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Produto</th>
                  <th className="numero">Pedido</th>
                  <th className="numero">Nas notas</th>
                  <th className="numero">Conferido</th>
                  <th className="numero">Preço pedido</th>
                  <th className="numero">Preço nota</th>
                  <th>Divergência</th>
                </tr>
              </thead>
              <tbody>
                {sc.divergencias.map((d) => (
                  <tr key={d.produto} className={d.problemas.length ? "divergente" : ""}>
                    <td>
                      <strong>{d.codigo}</strong>
                      <small>{d.descricao}</small>
                    </td>
                    <td className="numero">{qtd(d.pedida)}</td>
                    <td className="numero">{qtd(d.na_nota)}</td>
                    <td className="numero">{qtd(d.conferida)}</td>
                    <td className="numero">{d.preco_pedido ? reais(d.preco_pedido) : "—"}</td>
                    <td className="numero">{d.preco_nota ? reais(d.preco_nota) : "—"}</td>
                    <td>{d.problemas.join("; ") || "OK"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <Confirmacao
        aberta={finalizar}
        titulo={`Finalizar o recebimento da ${sc.codigo}?`}
        textoConfirmar="Finalizar"
        processando={acao.isPending}
        erro={acao.error ? mensagemDeErro(acao.error) : null}
        aoConfirmar={() =>
          acao.mutate({ caminho: `${sc.id}/finalizar/` }, { onSuccess: () => setFinalizar(false) })
        }
        aoCancelar={() => setFinalizar(false)}
      >
        A solicitação fica concluída.{" "}
        {problemas.length > 0 &&
          `${problemas.length} produto(s) com divergência ficam registrados no histórico.`}
      </Confirmacao>
    </div>
  );
}

function LancarNota({ sc, acao }: { sc: ConferenciaSC; acao: Acao }) {
  const [chave, setChave] = useState("");
  const digitos = chave.replace(/\D/g, "");

  function lancar(dados: object) {
    acao.mutate({ caminho: `${sc.id}/notas/`, dados }, { onSuccess: () => setChave("") });
  }

  async function arquivo(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) lancar({ xml: await f.text() });
  }

  return (
    <section className="cartao bloco">
      <h3>A mercadoria chegou</h3>
      <form
        className="lancar-nota"
        onSubmit={(e) => {
          e.preventDefault();
          if (digitos.length === 44) lancar({ chave: digitos });
        }}
      >
        <ScanBarcode size={20} />
        <input
          aria-label="Chave da nota"
          placeholder="Bipe o código de barras do DANFE ou digite a chave (44 números)"
          value={chave}
          onChange={(e) => setChave(e.target.value)}
          autoFocus
        />
        <button className="botao botao-primario" disabled={digitos.length !== 44 || acao.isPending}>
          {acao.isPending ? "Buscando a nota…" : "Lançar nota"}
        </button>
        <label className="botao botao-secundario" title="Se a nota não estiver no nfecloud">
          <FileUp size={16} /> Enviar XML
          <input type="file" accept=".xml,text/xml" hidden onChange={(e) => void arquivo(e)} />
        </label>
      </form>
      <p className="ajuda">O XML vem do nfecloud. Uma solicitação pode ter mais de uma nota.</p>
    </section>
  );
}

function Nota({
  nota,
  acao,
  pode,
  pendentes,
}: {
  nota: NotaConferencia;
  acao: Acao;
  pode: boolean;
  pendentes: ItemSC[];
}) {
  const editavel = pode && nota.status === "conferindo";
  const [remover, setRemover] = useState(false);
  const faltam = nota.itens.filter((i) => !i.produto).length;
  return (
    <section className="cartao bloco nota">
      <div className="cabecalho-nota">
        <div>
          <h3>
            NF {nota.numero}
            {nota.serie && `-${nota.serie}`}{" "}
            <span className={`etiqueta ${nota.status === "conferida" ? "sucesso" : "destaque"}`}>
              {nota.status_rotulo}
            </span>
          </h3>
          <small>
            {nota.emitente.nome} · emitida {dataHora(nota.emissao)} · {reais(nota.valor_total)} · chegou{" "}
            {dataHora(nota.chegou_em)} ({nota.chegou_por})
            {nota.conferida_em && ` · conferida ${dataHora(nota.conferida_em)} (${nota.conferida_por})`}
          </small>
        </div>
        {editavel && (
          <div className="acoes">
            <button className="botao-link perigo" onClick={() => setRemover(true)}>
              <Trash2 size={14} /> Remover
            </button>
            <button
              className="botao botao-primario"
              disabled={faltam > 0 || acao.isPending}
              title={faltam ? `Faltam ${faltam} item(ns) para vincular` : ""}
              onClick={() => acao.mutate({ caminho: `notas/${nota.id}/concluir/` })}
            >
              <Check size={16} /> Concluir conferência
            </button>
          </div>
        )}
      </div>
      {nota.avisos.map((a) => (
        <div key={a} className="alerta-aviso">
          {a}
        </div>
      ))}
      <div className="tabela-rolagem">
        <table className="tabela itens-nota">
          <thead>
            <tr>
              <th>Na nota</th>
              <th className="numero">Qtd nota</th>
              <th className="numero">Valor un.</th>
              <th>Produto PR</th>
              <th
                className="numero"
                title="Quantas unidades do produto vêm em 1 unidade da nota (ex.: caixa com 12)"
              >
                Fator
              </th>
              <th className="numero">Qtd produto</th>
              <th className="numero">Conferido</th>
            </tr>
          </thead>
          <tbody>
            {nota.itens.map((item) => (
              <LinhaItem
                key={item.id}
                nota={nota}
                item={item}
                acao={acao}
                editavel={editavel}
                pendentes={pendentes}
              />
            ))}
          </tbody>
        </table>
      </div>
      <Confirmacao
        aberta={remover}
        titulo={`Remover a NF ${nota.numero}?`}
        textoConfirmar="Remover"
        tipo="perigo"
        processando={acao.isPending}
        aoConfirmar={() =>
          acao.mutate({ caminho: `notas/${nota.id}/remover/` }, { onSuccess: () => setRemover(false) })
        }
        aoCancelar={() => setRemover(false)}
      >
        A nota sai desta conferência (dá para lançar de novo depois).
      </Confirmacao>
    </section>
  );
}

function LinhaItem({
  nota,
  item,
  acao,
  editavel,
  pendentes,
}: {
  nota: NotaConferencia;
  item: ItemNota;
  acao: Acao;
  editavel: boolean;
  pendentes: ItemSC[];
}) {
  const salvar = (dados: object) =>
    acao.mutate({ caminho: `notas/${nota.id}/item/`, dados: { item: item.id, ...dados } });
  const divergente =
    item.quantidade_conferida !== null && item.quantidade_conferida !== item.quantidade_convertida;
  return (
    <tr className={!item.produto ? "sem-vinculo" : divergente ? "divergente" : ""}>
      <td>
        <strong>{item.codigo_fornecedor}</strong> {item.descricao}
        <small>
          {item.unidade}
          {item.ean && ` · EAN ${item.ean}`}
        </small>
      </td>
      <td className="numero">
        {qtd(item.quantidade)} {item.unidade}
      </td>
      <td className="numero">{reais(item.valor_unitario)}</td>
      <td className="coluna-produto">
        {item.produto ? (
          <div className="escolhido">
            <div>
              <strong>{item.produto.codigo}</strong>
              <small>
                {item.produto.descricao}
                {item.origem && ` · ${ORIGEM[item.origem]}`}
              </small>
            </div>
            {editavel && (
              <button
                type="button"
                className="botao-link"
                title="Trocar o produto"
                onClick={() => salvar({ produto: 0 })}
              >
                <X size={14} />
              </button>
            )}
          </div>
        ) : editavel ? (
          <div className="vincular">
            {pendentes.length > 0 && (
              <select
                aria-label="Item do pedido"
                value=""
                disabled={acao.isPending}
                onChange={(e) => e.target.value && salvar({ produto: Number(e.target.value) })}
              >
                <option value="">Item do pedido ainda não vinculado…</option>
                {pendentes.map((i) => (
                  <option key={i.id} value={i.produto.id}>
                    {i.produto.codigo} · {i.descricao} ({qtd(String(i.quantidade))})
                  </option>
                ))}
              </select>
            )}
            <BuscarProduto aoEscolher={(p) => salvar({ produto: p.id })} />
          </div>
        ) : (
          "—"
        )}
      </td>
      <td className="numero">
        {editavel ? (
          <CampoNumero valor={item.fator} rotulo="Fator" aoSalvar={(v) => salvar({ fator: v })} />
        ) : (
          qtd(item.fator)
        )}
      </td>
      <td className="numero">{qtd(item.quantidade_convertida)}</td>
      <td className="numero">
        {editavel ? (
          <CampoNumero
            valor={item.quantidade_conferida ?? ""}
            dica={item.quantidade_convertida}
            rotulo="Quantidade conferida"
            aoSalvar={(v) => salvar({ quantidade_conferida: v })}
          />
        ) : (
          qtd(item.quantidade_conferida)
        )}
      </td>
    </tr>
  );
}

/** Campo numérico que salva ao sair (ou Enter). Aceita vírgula. */
function CampoNumero({
  valor,
  dica,
  rotulo,
  aoSalvar,
}: {
  valor: string;
  dica?: string;
  rotulo: string;
  aoSalvar: (valor: string) => void;
}) {
  const [texto, setTexto] = useState(valor ? qtd(valor) : "");
  const [base, setBase] = useState(valor);
  if (valor !== base) {
    setBase(valor);
    setTexto(valor ? qtd(valor) : "");
  }
  function confirmar() {
    const numero = texto.replace(/\./g, "").replace(",", ".").trim();
    if (numero && Number(numero) !== Number(valor || NaN)) aoSalvar(numero);
  }
  return (
    <input
      aria-label={rotulo}
      inputMode="decimal"
      placeholder={dica ? qtd(dica) : ""}
      value={texto}
      onChange={(e) => setTexto(e.target.value.replace(/[^\d,.]/g, ""))}
      onBlur={confirmar}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
      }}
    />
  );
}
