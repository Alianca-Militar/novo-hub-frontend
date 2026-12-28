import { mensagemDeErro } from "@/shared";
import { useDeferredValue, useState } from "react";
import { Link } from "react-router";

import { Busca } from "@/components/busca/busca";
import { Paginacao } from "@/components/paginacao/paginacao";

import { CLASSE_STATUS, dataHora, nomeProduto, useFiltros, useProdutosEstoque } from "../estoque_api";

/** Estoque → Produto acabado: saldo, reservado, a caminho (produção + facção) e situação de cada SKU. */
export function ProdutosEstoque() {
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState("");
  const [subcategoria, setSubcategoria] = useState("");
  const [comSaldo, setComSaldo] = useState(false);
  const [pagina, setPagina] = useState(1);
  const buscaAdiada = useDeferredValue(busca);
  const filtros = useFiltros();
  const { data, error, isPending, isFetching } = useProdutosEstoque({
    busca: buscaAdiada.trim(),
    status,
    subcategoria,
    com_saldo: comSaldo ? "1" : "",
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
        <Busca valor={busca} aoMudar={mudar(setBusca)} placeholder="SKU, EAN, descrição ou referência" />
        <select aria-label="Situação" value={status} onChange={(e) => mudar(setStatus)(e.target.value)}>
          <option value="">Todas as situações</option>
          <option value="critico">Crítico</option>
          <option value="atencao">Atenção</option>
          <option value="ok">OK</option>
          <option value="sem_minimo">Sem mínimo</option>
        </select>
        <select
          aria-label="Linha (subcategoria)"
          value={subcategoria}
          onChange={(e) => mudar(setSubcategoria)(e.target.value)}
        >
          <option value="">Todas as linhas</option>
          {filtros.data?.subcategorias.map((s) => (
            <option key={s.id} value={s.id}>
              {s.categoria_nome} › {s.nome}
            </option>
          ))}
        </select>
        <label className="campo-check">
          <input type="checkbox" checked={comSaldo} onChange={(e) => mudar(setComSaldo)(e.target.checked)} />
          Só com saldo
        </label>
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar o estoque.")}
        </div>
      )}

      <div className={`cartao tabela-rolagem${isFetching ? " atualizando" : ""}`}>
        <table className="tabela">
          <thead>
            <tr>
              <th>SKU</th>
              <th>Produto</th>
              <th className="numero">Saldo</th>
              <th className="numero">Reservado</th>
              <th className="numero">Disponível</th>
              <th className="numero" title="OPs internas abertas">
                Em produção
              </th>
              <th className="numero" title="OPs de facção abertas">
                Na facção
              </th>
              <th className="numero">Mín. / Crít.</th>
              <th>Situação</th>
              <th>Último inventário</th>
            </tr>
          </thead>
          <tbody>
            {isPending && (
              <tr>
                <td className="vazio" colSpan={10}>
                  Carregando…
                </td>
              </tr>
            )}
            {data?.resultados.length === 0 && (
              <tr>
                <td className="vazio" colSpan={10}>
                  Nenhum produto encontrado.
                </td>
              </tr>
            )}
            {data?.resultados.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link to={`/estoque/produtos/${p.id}`}>{p.codigo}</Link>
                  <small>{p.referencia}</small>
                </td>
                <td>{nomeProduto(p)}</td>
                <td className="numero">
                  <strong>{p.saldo}</strong>
                </td>
                <td className="numero">{p.reservado || ""}</td>
                <td className="numero">{p.disponivel}</td>
                <td className="numero">{p.em_producao || ""}</td>
                <td className="numero">{p.em_faccao || ""}</td>
                <td className="numero">{p.minimo || p.critico ? `${p.minimo} / ${p.critico}` : "—"}</td>
                <td>
                  <span className={`etiqueta ${CLASSE_STATUS[p.status]}`}>{p.status_rotulo}</span>
                </td>
                <td>{p.ultimo_inventario_em ? dataHora(p.ultimo_inventario_em) : <small>nunca</small>}</td>
              </tr>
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
          rotulo="produtos"
        />
      )}
    </div>
  );
}
