import { mensagemDeErro } from "@/shared";
import { ArrowLeft, Printer } from "lucide-react";
import { createPortal } from "react-dom";
import { Link, useParams } from "react-router";

import { CodigoBarras } from "@/components/codigo_barras/codigo_barras";

import { dataHora, useOc, type OrdemCorteDetalhe } from "../ordens_corte/ordens_corte_api";

import "./imprimir_oc.css";

/** PCP → OC → Imprimir: a folha da ordem de corte (A4), com o código de barras da OC para o risco. */
export function ImprimirOc() {
  const id = Number(useParams().id);
  const { data: oc, isPending, error } = useOc(id);

  if (isPending) return <p className="carregando-tela">Carregando…</p>;
  if (error || !oc) {
    return (
      <div className="alerta-erro" role="alert">
        {mensagemDeErro(error, "Não foi possível carregar a OC.")} <Link to="/pcp/ocs">Voltar</Link>
      </div>
    );
  }

  return (
    <div className="pagina-imprimir-oc">
      <div className="barra-impressao">
        <Link to={`/pcp/ocs/${oc.id}`} className="botao-link voltar">
          <ArrowLeft size={16} />
          Voltar
        </Link>
        <button className="botao botao-primario" onClick={() => window.print()}>
          <Printer size={16} />
          Imprimir
        </button>
      </div>

      <div className="previa-folha">
        <FolhaOc oc={oc} />
      </div>

      {/* Cópia que só aparece na impressão (fora do layout do HUB). */}
      {createPortal(
        <div className="impressao-oc" aria-hidden>
          <FolhaOc oc={oc} />
        </div>,
        document.body,
      )}
    </div>
  );
}

function FolhaOc({ oc }: { oc: OrdemCorteDetalhe }) {
  const quem = (em: string | null, por: string | null) => (em ? `${dataHora(em)} · ${por ?? "—"}` : "—");
  const cortada = oc.itens.reduce((soma, i) => soma + i.cortada, 0);
  const varias = oc.referencias.length > 1;
  const comPartes = oc.referencias.filter((r) => r.partes.length > 0);

  return (
    <article className="folha-oc">
      <header>
        <div>
          <h1>Ordem de Corte</h1>
          {oc.conjunto && (
            <p className="referencia">
              Conjunto {oc.conjunto.codigo} · {oc.conjunto.descricao} · {oc.conjunto.conjuntos} conjuntos
            </p>
          )}
          {oc.referencias.map((r) => (
            <p key={r.id} className="referencia">
              {r.codigo} · {r.descricao}
            </p>
          ))}
        </div>
        <div className="codigo-oc">
          <div className="barras">
            <CodigoBarras texto={oc.codigo} />
          </div>
          <strong>{oc.codigo}</strong>
        </div>
      </header>

      <dl>
        <div>
          <dt>Criada</dt>
          <dd>{quem(oc.criada_em, oc.criada_por)}</dd>
        </div>
        <div>
          <dt>Início do corte</dt>
          <dd>{quem(oc.iniciada_em, oc.iniciada_por)}</dd>
        </div>
        <div>
          <dt>Conferida</dt>
          <dd>{quem(oc.conferida_em, oc.conferida_por)}</dd>
        </div>
        <div>
          <dt>Fim do corte</dt>
          <dd>{quem(oc.fechada_em, oc.fechada_por)}</dd>
        </div>
        <div className="largo">
          <dt>Observações</dt>
          <dd>{oc.observacoes || "—"}</dd>
        </div>
      </dl>

      {oc.conjunto && (
        <table className="pedido-conjunto">
          <thead>
            <tr>
              <th>Conjunto</th>
              <th>Cor</th>
              <th>Tam.</th>
              <th className="numero">Qtd</th>
              <th>Parte de cima</th>
              <th>Parte de baixo</th>
            </tr>
          </thead>
          <tbody>
            {oc.conjunto.pedido.map((p) => (
              <tr key={p.produto}>
                <td>{p.produto}</td>
                <td>{p.cor || "—"}</td>
                <td>{p.tamanho || "—"}</td>
                <td className="numero">{p.quantidade}</td>
                <td>{p.cima ? `${p.cima.codigo} (${p.cima.tamanho})` : "—"}</td>
                <td>{p.baixo ? `${p.baixo.codigo} (${p.baixo.tamanho})` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <table>
        <thead>
          <tr>
            <th>#</th>
            {varias && <th>Ref.</th>}
            <th>Código</th>
            <th>Descrição</th>
            <th>Cor</th>
            <th>Tam.</th>
            <th className="numero">Qtd pedida</th>
            <th className="numero">Qtd cortada</th>
            <th>Pacotes</th>
            <th className="obs">Obs. corte</th>
          </tr>
        </thead>
        <tbody>
          {oc.itens.map((item, i) => (
            <tr key={item.id}>
              <td>{i + 1}</td>
              {varias && <td>{item.referencia_codigo}</td>}
              <td>{item.codigo}</td>
              <td>{item.descricao}</td>
              <td>{item.cor ?? "—"}</td>
              <td>{item.tamanho ?? "—"}</td>
              <td className="numero">{item.quantidade}</td>
              <td className="numero">{item.pacotes.length ? item.cortada : ""}</td>
              <td>{item.pacotes.map((p) => p.quantidade).join(" + ")}</td>
              <td className="obs" />
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={varias ? 6 : 5}>Total</td>
            <td className="numero">{oc.pecas}</td>
            <td className="numero">{cortada || ""}</td>
            <td colSpan={2} />
          </tr>
        </tfoot>
      </table>

      {comPartes.map((r) => (
        <p key={r.id} className="partes">
          Partes do corte{varias && ` (${r.codigo})`}:{" "}
          {r.partes.map((p) => `${p.nome} ×${p.quantidade}`).join(" · ")}
        </p>
      ))}
    </article>
  );
}
