import { mensagemDeErro } from "@/shared";
import { useDeferredValue, useState } from "react";
import { Link, useSearchParams } from "react-router";

import { Busca } from "@/components/busca/busca";
import { Paginacao } from "@/components/paginacao/paginacao";

import { dataHora, nomeProduto, useMovimentos, type Movimento } from "../estoque_api";

/** Estoque → Movimentações: o livro (entradas da Expedição, saídas de picking, ajustes e inventários). */
export function Movimentacoes() {
  const [parametros, setParametros] = useSearchParams();
  const produto = parametros.get("produto") ?? "";
  const [busca, setBusca] = useState("");
  const [tipo, setTipo] = useState("");
  const [origem, setOrigem] = useState("");
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");
  const [pagina, setPagina] = useState(1);
  const buscaAdiada = useDeferredValue(busca);
  const { data, error, isPending, isFetching } = useMovimentos({
    produto,
    busca: buscaAdiada.trim(),
    tipo,
    origem,
    de,
    ate,
    pagina,
  });

  function mudar<T>(set: (v: T) => void) {
    return (valor: T) => {
      set(valor);
      setPagina(1);
    };
  }

  return (
    <div>
      <div className="filtros">
        {produto ? (
          <span className="etiqueta">
            Um SKU só ·{" "}
            <button className="botao-link" onClick={() => setParametros({})}>
              ver todos
            </button>
          </span>
        ) : (
          <Busca
            valor={busca}
            aoMudar={mudar(setBusca)}
            placeholder="SKU, descrição, referência ou observação"
          />
        )}
        <select aria-label="Tipo" value={tipo} onChange={(e) => mudar(setTipo)(e.target.value)}>
          <option value="">Todos os tipos</option>
          <option value="entrada">Entrada</option>
          <option value="saida">Saída</option>
          <option value="ajuste">Ajuste</option>
        </select>
        <select aria-label="Origem" value={origem} onChange={(e) => mudar(setOrigem)(e.target.value)}>
          <option value="">Todas as origens</option>
          <option value="expedicao">Expedição</option>
          <option value="picking">Picking</option>
          <option value="ajuste">Ajuste manual</option>
          <option value="inventario">Inventário</option>
        </select>
        <label>
          de <input type="date" value={de} onChange={(e) => mudar(setDe)(e.target.value)} />
        </label>
        <label>
          até <input type="date" value={ate} onChange={(e) => mudar(setAte)(e.target.value)} />
        </label>
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar as movimentações.")}
        </div>
      )}

      <div className={`cartao tabela-rolagem${isFetching ? " atualizando" : ""}`}>
        <table className="tabela">
          <thead>
            <tr>
              <th>Data</th>
              <th>SKU</th>
              <th>Tipo</th>
              <th>Documento</th>
              <th className="numero">Qtd.</th>
              <th className="numero">Saldo depois</th>
              <th>Observação</th>
              <th>Usuário</th>
            </tr>
          </thead>
          <tbody>
            {isPending && (
              <tr>
                <td className="vazio" colSpan={8}>
                  Carregando…
                </td>
              </tr>
            )}
            {data?.resultados.length === 0 && (
              <tr>
                <td className="vazio" colSpan={8}>
                  Nenhuma movimentação.
                </td>
              </tr>
            )}
            {data?.resultados.map((m) => (
              <LinhaMovimento key={m.id} movimento={m} />
            ))}
          </tbody>
        </table>
      </div>
      {data && (
        <Paginacao
          total={data.total}
          porPagina={data.por_pagina}
          pagina={pagina}
          aoMudar={setPagina}
          rotulo="movimentações"
        />
      )}
    </div>
  );
}

function Documento({ m }: { m: Movimento }) {
  if (m.picking_id) return <Link to={`/estoque/pickings/${m.picking_id}`}>{m.referencia_doc}</Link>;
  if (m.inventario_id) return <Link to={`/estoque/inventarios/${m.inventario_id}`}>{m.referencia_doc}</Link>;
  return (
    <>
      {m.referencia_doc ?? "—"}
      {m.op && <small>{m.op}</small>}
    </>
  );
}

export function LinhaMovimento({ movimento: m, semProduto }: { movimento: Movimento; semProduto?: boolean }) {
  return (
    <tr>
      <td>{dataHora(m.criado_em)}</td>
      {!semProduto && (
        <td>
          <Link to={`/estoque/produtos/${m.produto.id}`}>{m.produto.codigo}</Link>
          <small>{nomeProduto(m.produto)}</small>
        </td>
      )}
      <td>
        {m.tipo_rotulo}
        <small>{m.origem_rotulo}</small>
      </td>
      <td>
        <Documento m={m} />
      </td>
      <td className={`numero ${m.quantidade > 0 ? "positivo" : "negativo"}`}>
        {m.quantidade > 0 ? "+" : ""}
        {m.quantidade}
      </td>
      <td className="numero">{m.saldo_apos}</td>
      <td>{m.observacao}</td>
      <td>{m.usuario ?? "—"}</td>
    </tr>
  );
}
