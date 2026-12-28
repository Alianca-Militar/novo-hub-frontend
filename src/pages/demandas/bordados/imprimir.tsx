import { mensagemDeErro } from "@/shared";
import { ArrowLeft, Printer } from "lucide-react";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Link, useParams } from "react-router";

import { dataHora } from "@/pages/pcp/ordens_producao/ordens_producao_api";

import {
  dataCurta,
  nomeProduto,
  porBase,
  useBordado,
  useConsolidado,
  useMarcarImpresso,
  type DetalheBordado,
  type GrupoConsolidado,
} from "../demandas_api";

// Mesma folha A4 da OC/OP (prévia na tela + cópia só para a impressão).
import "@/pages/pcp/imprimir_oc/imprimir_oc.css";
import "../demandas.css";

function Folha({ voltar, children }: { voltar: string; children: React.ReactNode }) {
  return (
    <div className="pagina-imprimir-oc">
      <div className="barra-impressao">
        <Link to={voltar} className="botao-link voltar">
          <ArrowLeft size={16} /> Voltar
        </Link>
        <button className="botao botao-primario" onClick={() => window.print()}>
          <Printer size={16} /> Imprimir
        </button>
      </div>
      <div className="previa-folha">{children}</div>
      {createPortal(
        <div className="impressao-oc" aria-hidden>
          {children}
        </div>,
        document.body,
      )}
    </div>
  );
}

/** A lista de bordado de um pedido. Abrir a página registra que foi impresso (aviso "já impresso"). */
export function ImprimirBordado() {
  const id = Number(useParams().id);
  const { data, error } = useBordado(id);
  const impresso = useMarcarImpresso();
  const registrou = useRef(false);

  useEffect(() => {
    if (data && !registrou.current) {
      registrou.current = true;
      impresso.mutate(id);
    }
  }, [data, id, impresso]);

  if (error) return <div className="alerta-erro">{mensagemDeErro(error, "Não foi possível carregar.")}</div>;
  if (!data) return <p className="carregando-tela">Carregando…</p>;
  return (
    <Folha voltar={`/demandas/bordados/${id}`}>
      <FolhaPedido pedido={data} />
    </Folha>
  );
}

function FolhaPedido({ pedido }: { pedido: DetalheBordado }) {
  return (
    <article className="folha-oc folha-bordado">
      <header>
        <div>
          <h1>Lista de bordado — {pedido.codigo}</h1>
          <p className="referencia">
            {pedido.loja.nome}
            {pedido.urgente && <strong> · URGENTE</strong>}
          </p>
        </div>
      </header>
      <dl>
        <div>
          <dt>Quem pediu</dt>
          <dd>{pedido.criado_por ?? "—"}</dd>
        </div>
        <div>
          <dt>Enviado</dt>
          <dd>{dataCurta(pedido.enviado_em)}</dd>
        </div>
        <div>
          <dt>Entregar até</dt>
          <dd>{dataCurta(pedido.data_limite)}</dd>
        </div>
        <div>
          <dt>Impresso em</dt>
          <dd>{dataHora(new Date().toISOString())}</dd>
        </div>
        {pedido.observacao && (
          <div className="largo">
            <dt>Observação</dt>
            <dd>{pedido.observacao}</dd>
          </div>
        )}
      </dl>
      {porBase(pedido.itens.flatMap((i) => i.camisas)).map((grupo) => (
        <table key={grupo[0].produto_base.id}>
          <thead>
            <tr>
              <th colSpan={4}>
                {grupo[0].produto_base.codigo} · {nomeProduto(grupo[0].produto_base)} —{" "}
                {grupo.reduce((s, c) => s + c.quantidade, 0)} camisas
              </th>
            </tr>
            <tr>
              <th className="marca">✓</th>
              <th>Texto do bordado</th>
              <th className="numero">Qtd.</th>
              <th>Observação</th>
            </tr>
          </thead>
          <tbody>
            {grupo.map((c) => (
              <tr key={c.id}>
                <td className="marca">{c.bordada ? "✓" : ""}</td>
                <td className="texto-bordado">{c.texto}</td>
                <td className="numero">{c.quantidade}</td>
                <td className="obs">{c.observacao}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </article>
  );
}

/** Todas as camisas por bordar, juntas por camisa base + texto: a folha da sala de bordado. */
export function ImprimirConsolidado() {
  const { data, error } = useConsolidado();
  if (error) return <div className="alerta-erro">{mensagemDeErro(error, "Não foi possível carregar.")}</div>;
  if (!data) return <p className="carregando-tela">Carregando…</p>;
  const bases = new Map<number, GrupoConsolidado[]>();
  for (const g of data.grupos) bases.set(g.produto_base.id, [...(bases.get(g.produto_base.id) ?? []), g]);
  return (
    <Folha voltar="/demandas/bordados">
      <article className="folha-oc folha-bordado">
        <header>
          <div>
            <h1>Bordados — consolidado</h1>
            <p className="referencia">
              {data.totais.camisas} camisas · {data.totais.linhas} textos · {data.totais.pedidos} pedidos ·
              impresso em {dataHora(new Date().toISOString())}
            </p>
          </div>
        </header>
        {data.grupos.length === 0 && <p>Nenhuma camisa por bordar.</p>}
        {[...bases.values()].map((grupos) => (
          <table key={grupos[0].produto_base.id}>
            <thead>
              <tr>
                <th colSpan={4}>
                  {grupos[0].produto_base.codigo} · {nomeProduto(grupos[0].produto_base)} —{" "}
                  {grupos.reduce((s, g) => s + g.quantidade, 0)} camisas
                </th>
              </tr>
              <tr>
                <th className="marca">✓</th>
                <th>Texto do bordado</th>
                <th className="numero">Qtd.</th>
                <th>Pedidos</th>
              </tr>
            </thead>
            <tbody>
              {grupos.map((g) => (
                <tr key={g.texto}>
                  <td className="marca" />
                  <td className="texto-bordado">{g.texto}</td>
                  <td className="numero">{g.quantidade}</td>
                  <td className="obs">
                    {g.pedidos
                      .map((p) => `${p.codigo} ${p.loja} (${p.quantidade})${p.urgente ? " URG" : ""}`)
                      .join(", ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </article>
    </Folha>
  );
}
