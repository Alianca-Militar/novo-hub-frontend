import { mensagemDeErro } from "@/shared";
import { ArrowLeft, Check, Undo2 } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";
import { CLASSE_NF, dataHora, nomeProduto, TIPO_ITEM } from "@/pages/estoque/estoque_api";

import { useAcaoNf, useNf } from "../financeiro_api";

/** Financeiro › NF pendentes › carga: o que vai na NF (loja, itens, expedição); liberar ou devolver. */
export function NfCarga() {
  const id = Number(useParams().id);
  const { data: c, error } = useNf(id);
  const acao = useAcaoNf(id);
  const pode = usePermissao("financeiro")("editar");
  const [janela, setJanela] = useState<"liberar" | "devolver" | null>(null);
  const [numero, setNumero] = useState("");
  const [motivo, setMotivo] = useState("");

  if (error) return <div className="alerta-erro">{mensagemDeErro(error, "Não foi possível carregar.")}</div>;
  if (!c) return <p className="ajuda">Carregando…</p>;
  const pendente = c.nf_status === "pendente";

  function fechar() {
    acao.reset();
    setJanela(null);
  }

  return (
    <div className="detalhe-nf">
      <Link to="/financeiro/nf" className="voltar">
        <ArrowLeft size={16} /> NF pendentes
      </Link>
      <div className="cabecalho-nf">
        <h2>
          {c.codigo}{" "}
          {c.nf_status && <span className={`etiqueta ${CLASSE_NF[c.nf_status]}`}>{c.nf_status_rotulo}</span>}
        </h2>
        {pode && pendente && (
          <div className="acoes">
            <button className="botao botao-secundario" onClick={() => setJanela("devolver")}>
              <Undo2 size={16} /> Devolver para ajuste
            </button>
            <button className="botao botao-primario" onClick={() => setJanela("liberar")}>
              <Check size={16} /> NF emitida
            </button>
          </div>
        )}
      </div>

      {c.nf_status === "devolvida" && (
        <div className="alerta-erro">
          Devolvida em {dataHora(c.nf_em)} por {c.nf_por}: {c.nf_motivo}. Aguardando o Estoque reenviar.
        </div>
      )}

      <dl className="cartao dados-nf">
        <div>
          <dt>Destinatário (loja)</dt>
          <dd>
            {c.loja?.nome}
            {c.loja?.sap_codigo && <small>SAP {c.loja.sap_codigo}</small>}
          </dd>
        </div>
        <div>
          <dt>CNPJ</dt>
          <dd>{c.loja?.cnpj || "—"}</dd>
        </div>
        <div>
          <dt>Pedidos</dt>
          <dd>{c.pedidos?.join(", ") || "—"}</dd>
        </div>
        <div>
          <dt>Transportadora</dt>
          <dd>{c.transportadora}</dd>
        </div>
        <div>
          <dt>Peso</dt>
          <dd>{String(c.peso ?? "").replace(".", ",")} kg</dd>
        </div>
        <div>
          <dt>Volumes</dt>
          <dd>{c.volumes}</dd>
        </div>
        <div>
          <dt>Conferida</dt>
          <dd>
            {dataHora(c.concluido_em)} · {c.concluido_por}
            {c.manual && " (sem bipar)"}
          </dd>
        </div>
        {c.nf_status === "liberada" && (
          <div>
            <dt>NF</dt>
            <dd>
              {c.nf_numero || "sem número"} · {c.nf_por} em {dataHora(c.nf_em)}
            </dd>
          </div>
        )}
      </dl>

      <section className="cartao tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>SKU</th>
              <th>Produto</th>
              <th className="numero">Quantidade</th>
            </tr>
          </thead>
          <tbody>
            {c.itens.map((i) => (
              <tr key={i.produto.id}>
                <td>{i.produto.codigo}</td>
                <td>{nomeProduto(i.produto)}</td>
                <td className="numero">{i.quantidade}</td>
              </tr>
            ))}
            <tr className="total">
              <td colSpan={2}>Total</td>
              <td className="numero">{c.pecas}</td>
            </tr>
          </tbody>
        </table>
      </section>

      {c.linhas && c.linhas.length > 0 && (
        <section className="cartao tabela-rolagem">
          <h3>Por pedido</h3>
          <table className="tabela">
            <thead>
              <tr>
                <th>Pedido</th>
                <th>SKU</th>
                <th className="numero">Quantidade</th>
              </tr>
            </thead>
            <tbody>
              {c.linhas.map((l) => (
                <tr key={l.id}>
                  <td>{l.pedido?.codigo}</td>
                  <td>
                    {l.produto.codigo}
                    {TIPO_ITEM[l.tipo] && ` (${TIPO_ITEM[l.tipo]})`}
                  </td>
                  <td className="numero">{l.quantidade}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <JanelaFormulario
        aberta={janela === "liberar"}
        titulo={`NF emitida para o ${c.codigo}`}
        textoSalvar="Liberar NF"
        processando={acao.isPending}
        erro={acao.error ? mensagemDeErro(acao.error) : null}
        aoSalvar={() => acao.mutate({ acao: "liberar", dados: { numero } }, { onSuccess: fechar })}
        aoFechar={fechar}
      >
        <p className="ajuda">
          As {c.pecas} peças ficam atendidas nos pedidos; o pedido todo atendido é finalizado.
        </p>
        <div className="campo">
          <label htmlFor="numero-nf">Número da NF (opcional)</label>
          <input id="numero-nf" maxLength={20} value={numero} onChange={(e) => setNumero(e.target.value)} />
        </div>
      </JanelaFormulario>

      <JanelaFormulario
        aberta={janela === "devolver"}
        titulo={`Devolver o ${c.codigo} ao Estoque`}
        textoSalvar="Devolver"
        processando={acao.isPending}
        erro={acao.error ? mensagemDeErro(acao.error) : null}
        aoSalvar={() => acao.mutate({ acao: "devolver", dados: { motivo } }, { onSuccess: fechar })}
        aoFechar={fechar}
      >
        <div className="campo">
          <label htmlFor="motivo-nf">O que precisa acertar</label>
          <input id="motivo-nf" maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
        </div>
      </JanelaFormulario>
    </div>
  );
}
