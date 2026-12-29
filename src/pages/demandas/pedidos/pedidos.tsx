import { mensagemDeErro } from "@/shared";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Fragment, useDeferredValue, useState } from "react";
import { Link } from "react-router";

import { Busca } from "@/components/busca/busca";

import { dataCurta, nomeProduto, useDemandas, type LinhaDemanda, type LojaFiltro } from "../demandas_api";

import "../demandas.css";

/**
 * Produção › Demandas › Demandas: itens dos pedidos das lojas que o estoque não cobriu (pendentes de produção),
 * com as OPs abertas do SKU. Quando a Expedição dá entrada das peças, os pedidos mais antigos reservam primeiro.
 */
export function DemandasLojas() {
  const [loja, setLoja] = useState("");
  const [urgente, setUrgente] = useState(false);
  const [busca, setBusca] = useState("");
  const [modo, setModo] = useState<"itens" | "pedidos">("itens");
  const { data, error, isPending, isFetching } = useDemandas(loja, urgente);
  const termo = useDeferredValue(busca.trim().toUpperCase());

  const itens = (data?.itens ?? []).filter(
    (i) =>
      !termo ||
      i.produto.codigo.toUpperCase().includes(termo) ||
      i.produto.descricao.toUpperCase().includes(termo) ||
      (i.produto.referencia ?? "").toUpperCase().includes(termo) ||
      i.pedido.codigo.toUpperCase().includes(termo),
  );
  const pendente = itens.reduce((s, i) => s + i.pendente, 0);
  const emProducao = itens.reduce((s, i) => s + i.em_producao, 0);
  const pedidos = new Set(itens.map((i) => i.pedido.id)).size;

  return (
    <div className="pagina-demandas-lojas">
      <div className="numeros">
        <div className="cartao">
          <strong>{modo === "pedidos" ? pedidos : itens.length}</strong>
          <span>{modo === "pedidos" ? "Pedidos com demanda" : "Itens com demanda"}</span>
        </div>
        <div className="cartao alerta">
          <strong>{pendente}</strong>
          <span>Peças pendentes de produção</span>
        </div>
        <div className="cartao">
          <strong>{emProducao}</strong>
          <span>Já em produção (OPs)</span>
        </div>
        <div className={`cartao ${itens.some((i) => !i.ops.length) ? "alerta" : ""}`}>
          <strong>{itens.filter((i) => !i.ops.length).length}</strong>
          <span>Itens sem OP</span>
        </div>
      </div>

      <div className="filtros">
        <Busca valor={busca} aoMudar={setBusca} placeholder="SKU, referência, descrição ou pedido" />
        <FiltroLoja lojas={data?.lojas} valor={loja} aoMudar={setLoja} />
        <label className="campo-check">
          <input type="checkbox" checked={urgente} onChange={(e) => setUrgente(e.target.checked)} />
          Só urgentes
        </label>
        <div className="alternar" role="group" aria-label="Exibição">
          <button className={modo === "itens" ? "ativo" : ""} onClick={() => setModo("itens")}>
            Por item
          </button>
          <button className={modo === "pedidos" ? "ativo" : ""} onClick={() => setModo("pedidos")}>
            Por pedido
          </button>
        </div>
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar as demandas.")}
        </div>
      )}

      <div className={`cartao tabela-rolagem${isFetching ? " atualizando" : ""}`}>
        {modo === "itens" ? (
          <TabelaItens itens={itens} carregando={isPending} />
        ) : (
          <TabelaPedidos itens={itens} carregando={isPending} />
        )}
      </div>
    </div>
  );
}

export function FiltroLoja({
  lojas,
  valor,
  aoMudar,
}: {
  lojas?: LojaFiltro[];
  valor: string;
  aoMudar: (v: string) => void;
}) {
  return (
    <select aria-label="Loja" value={valor} onChange={(e) => aoMudar(e.target.value)}>
      <option value="">Todas as lojas</option>
      {(lojas ?? []).map((l) => (
        <option key={l.id} value={l.id}>
          {l.nome}
        </option>
      ))}
    </select>
  );
}

function PedidoCodigo({ i }: { i: LinhaDemanda }) {
  return (
    <>
      <Link to={`/demandas/pedidos/${i.pedido.id}`} onClick={(e) => e.stopPropagation()}>
        <strong>{i.pedido.codigo}</strong>
      </Link>
      {i.pedido.urgente && <span className="etiqueta perigo">urgente</span>}
      {i.pedido.tipo === "personalizado" && <span className="etiqueta destaque">personalizado</span>}
      <small>{i.pedido.loja.sigla ?? i.pedido.loja.nome}</small>
    </>
  );
}

function Ops({ i }: { i: LinhaDemanda }) {
  if (!i.ops.length) return <span className="sem-op">Sem OP</span>;
  return (
    <span className="ops">
      {i.ops.map((op) => (
        <Link key={op.id} to={`/pcp/ops/${op.id}`} className="etiqueta" title={`Faltam ${op.falta} peças`}>
          {op.codigo} ({op.falta})
        </Link>
      ))}
    </span>
  );
}

function Produto({ i }: { i: LinhaDemanda }) {
  return (
    <>
      {i.produto.codigo}{" "}
      {i.tipo !== "padrao" && <span className="etiqueta">{i.tipo_rotulo.toLowerCase()}</span>}
      <small>{nomeProduto(i.produto)}</small>
      {i.observacao && <small className="obs">Obs.: {i.observacao}</small>}
    </>
  );
}

function Vazio({ carregando, colunas }: { carregando: boolean; colunas: number }) {
  return (
    <tr>
      <td className="vazio" colSpan={colunas}>
        {carregando ? "Carregando…" : "Nenhum item pendente de produção."}
      </td>
    </tr>
  );
}

function TabelaItens({ itens, carregando }: { itens: LinhaDemanda[]; carregando: boolean }) {
  return (
    <table className="tabela">
      <thead>
        <tr>
          <th>Pedido</th>
          <th>Produto</th>
          <th className="numero">Pedida</th>
          <th className="numero">Reservada</th>
          <th className="numero">Pendente</th>
          <th className="numero">Em produção</th>
          <th>Enviado</th>
          <th>Entregar até</th>
          <th>OPs</th>
        </tr>
      </thead>
      <tbody>
        {itens.length === 0 && <Vazio carregando={carregando} colunas={9} />}
        {itens.map((i) => (
          <tr key={i.id} className={i.pedido.urgente ? "urgente" : ""}>
            <td>
              <PedidoCodigo i={i} />
            </td>
            <td>
              <Produto i={i} />
            </td>
            <td className="numero">{i.quantidade}</td>
            <td className="numero">{i.reservada || ""}</td>
            <td className="numero destaque">{i.pendente}</td>
            <td className="numero">{i.em_producao || ""}</td>
            <td>{dataCurta(i.pedido.enviado_em)}</td>
            <td>{dataCurta(i.pedido.data_limite)}</td>
            <td>
              <Ops i={i} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function TabelaPedidos({ itens, carregando }: { itens: LinhaDemanda[]; carregando: boolean }) {
  const [abertos, setAbertos] = useState<Set<number>>(new Set());
  const grupos = new Map<number, LinhaDemanda[]>();
  for (const i of itens) grupos.set(i.pedido.id, [...(grupos.get(i.pedido.id) ?? []), i]);

  function alternar(id: number) {
    setAbertos((atual) => {
      const novo = new Set(atual);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      return novo;
    });
  }

  return (
    <table className="tabela">
      <thead>
        <tr>
          <th aria-label="Abrir" />
          <th>Pedido</th>
          <th>Quem pediu</th>
          <th>Enviado</th>
          <th>Entregar até</th>
          <th className="numero">Itens</th>
          <th className="numero">Pendente</th>
        </tr>
      </thead>
      <tbody>
        {grupos.size === 0 && <Vazio carregando={carregando} colunas={7} />}
        {[...grupos.values()].map((linhas) => {
          const p = linhas[0];
          const aberto = abertos.has(p.pedido.id);
          return (
            <Fragment key={p.pedido.id}>
              <tr
                className={`clicavel${p.pedido.urgente ? " urgente" : ""}`}
                onClick={() => alternar(p.pedido.id)}
              >
                <td>{aberto ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</td>
                <td>
                  <PedidoCodigo i={p} />
                  {p.pedido.observacao && <small className="obs">Obs.: {p.pedido.observacao}</small>}
                </td>
                <td>{p.pedido.criado_por ?? "—"}</td>
                <td>{dataCurta(p.pedido.enviado_em)}</td>
                <td>{dataCurta(p.pedido.data_limite)}</td>
                <td className="numero">{linhas.length}</td>
                <td className="numero destaque">{linhas.reduce((s, i) => s + i.pendente, 0)}</td>
              </tr>
              {aberto &&
                linhas.map((i) => (
                  <tr key={i.id} className="sublinha">
                    <td />
                    <td colSpan={2}>
                      <Produto i={i} />
                    </td>
                    <td colSpan={2}>
                      Pedida {i.quantidade} · reservada {i.reservada}
                    </td>
                    <td colSpan={2} className="numero">
                      <span className="destaque">{i.pendente} pendentes</span> <Ops i={i} />
                    </td>
                  </tr>
                ))}
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}
