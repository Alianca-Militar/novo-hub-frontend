import { mensagemDeErro } from "@/shared";
import { Scissors } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { Outlet, useNavigate } from "react-router";

import { Abas } from "@/components/abas/abas";

import { usePermissao } from "@/auth/use_permissao";
import { Busca } from "@/components/busca/busca";

import { useCriarOc } from "@/pages/pcp/ordens_corte/ordens_corte_api";
import { useNecessidade } from "./relatorios_api";

import "./relatorios.css";

const MAX_SKUS_OC = 99;

const ABAS = [
  { caminho: "necessidade", rotulo: "Necessidade de produção" },
  { caminho: "em-producao", rotulo: "Pedidos em produção" },
];

/** Produção › Demandas › Relatórios: necessidade de produção e o que está em produção (OPs abertas). */
export function Relatorios() {
  return (
    <div className="relatorios-demandas">
      <Abas abas={ABAS} rotulo="Relatórios" />
      <Outlet />
    </div>
  );
}

/**
 * Produção › Demandas › Relatórios → Necessidade de produção: o que produzir para voltar ao mínimo e atender os
 * pedidos das lojas. cobertura = saldo + em produção + na facção − reservado;
 * necessidade = mínimo + pedidos das lojas − cobertura.
 * Marca os SKUs, ajusta as quantidades e cria a OC.
 */
export function Necessidade() {
  const { data, error, isPending, isFetching } = useNecessidade();
  const pode = usePermissao("pcp");
  const criarOc = useCriarOc();
  const navegar = useNavigate();
  const [busca, setBusca] = useState("");
  const [linha, setLinha] = useState("");
  const [soCriticos, setSoCriticos] = useState(false);
  const [marcados, setMarcados] = useState<Record<number, string>>({}); // produto → quantidade digitada
  const buscaAdiada = useDeferredValue(busca.trim().toUpperCase());

  const linhas = useMemo(
    () => [...new Set((data?.itens ?? []).map((i) => i.subcategoria ?? "Sem linha"))].sort(),
    [data],
  );
  const visiveis = (data?.itens ?? []).filter(
    (i) =>
      (!linha || (i.subcategoria ?? "Sem linha") === linha) &&
      (!soCriticos || i.critica) &&
      (!buscaAdiada ||
        i.codigo.toUpperCase().includes(buscaAdiada) ||
        i.referencia.toUpperCase().includes(buscaAdiada) ||
        i.descricao.toUpperCase().includes(buscaAdiada)),
  );
  const escolhidos = Object.entries(marcados)
    .map(([produto, qtd]) => [Number(produto), Number(qtd)] as const)
    .filter(([, qtd]) => qtd > 0);
  const pecas = escolhidos.reduce((soma, [, qtd]) => soma + qtd, 0);

  function marcar(produto: number, quantidade: number | null) {
    setMarcados((atual) => {
      const novo = { ...atual };
      if (quantidade === null) delete novo[produto];
      else novo[produto] = String(quantidade);
      return novo;
    });
  }

  function marcarVisiveis(marcar: boolean) {
    setMarcados((atual) => {
      const novo = { ...atual };
      for (const i of visiveis) {
        if (marcar) novo[i.produto] ??= String(i.necessidade);
        else delete novo[i.produto];
      }
      return novo;
    });
  }

  function criar() {
    criarOc.mutate(
      { itens: Object.fromEntries(escolhidos), observacoes: "Criada pelo relatório de necessidade" },
      { onSuccess: (oc) => navegar(`/pcp/ocs/${oc.id}`) },
    );
  }

  const lojas = data?.lojas ?? [];
  const colunas = 10 + lojas.length;
  const todosMarcados = visiveis.length > 0 && visiveis.every((i) => marcados[i.produto] !== undefined);

  return (
    <div className="pagina-necessidade">
      <p className="ajuda">
        SKUs abaixo do estoque mínimo (definido na tela do SKU, em Estoque) ou com pedido de loja esperando
        produção. Cobertura = saldo + em produção + na facção − reservado. Necessidade = mínimo + pedidos das
        lojas − cobertura.
      </p>

      <div className="filtros">
        <Busca valor={busca} aoMudar={setBusca} placeholder="SKU, referência ou descrição" />
        <select aria-label="Linha" value={linha} onChange={(e) => setLinha(e.target.value)}>
          <option value="">Todas as linhas</option>
          {linhas.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
        <label className="campo-check">
          <input type="checkbox" checked={soCriticos} onChange={(e) => setSoCriticos(e.target.checked)} />
          Só abaixo do crítico
        </label>
      </div>

      {data && (
        <div className="numeros">
          {(
            [
              ["SKUs com necessidade", data.totais.skus, ""],
              ["Total a produzir", data.totais.pecas, "destaque"],
              ["Pedidos das lojas", data.totais.para_lojas, ""],
              ["Repor estoque", data.totais.repor, ""],
              ["Abaixo do crítico", data.totais.criticos, data.totais.criticos ? "alerta" : ""],
            ] as const
          ).map(([rotulo, valor, classe]) => (
            <div key={rotulo} className={`cartao ${classe}`}>
              <strong>{valor}</strong>
              <span>{rotulo}</span>
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível calcular a necessidade.")}
        </div>
      )}

      {pode("criar") && escolhidos.length > 0 && (
        <div className="cartao barra-oc">
          <span>
            <strong>{escolhidos.length}</strong> SKUs marcados · <strong>{pecas}</strong> peças
          </span>
          {escolhidos.length > MAX_SKUS_OC && (
            <span className="erro">A OC aceita até {MAX_SKUS_OC} SKUs.</span>
          )}
          {criarOc.error && <span className="erro">{mensagemDeErro(criarOc.error)}</span>}
          <button className="botao botao-secundario" onClick={() => setMarcados({})}>
            Desmarcar
          </button>
          <button
            className="botao botao-primario"
            disabled={criarOc.isPending || escolhidos.length > MAX_SKUS_OC}
            onClick={criar}
          >
            <Scissors size={16} /> Criar OC
          </button>
        </div>
      )}

      <div className={`cartao tabela-rolagem${isFetching ? " atualizando" : ""}`}>
        <table className="tabela">
          <thead>
            <tr>
              {pode("criar") && (
                <th>
                  <input
                    type="checkbox"
                    aria-label="Marcar todos"
                    checked={todosMarcados}
                    onChange={(e) => marcarVisiveis(e.target.checked)}
                  />
                </th>
              )}
              <th>SKU</th>
              <th>Produto</th>
              <th className="numero">Saldo</th>
              <th className="numero">Reserv.</th>
              <th className="numero">Disp.</th>
              <th className="numero">Mín.</th>
              <th className="numero" title="Em produção + na facção (OPs abertas)">
                Em prod.
              </th>
              {lojas.map((l) => (
                <th key={l.id} className="numero">
                  {l.sigla ?? l.nome}
                </th>
              ))}
              <th className="numero">Repor est.</th>
              <th className="numero">Total</th>
              {pode("criar") && <th className="numero">Na OC</th>}
            </tr>
          </thead>
          <tbody>
            {isPending && (
              <tr>
                <td className="vazio" colSpan={colunas}>
                  Calculando…
                </td>
              </tr>
            )}
            {data && visiveis.length === 0 && (
              <tr>
                <td className="vazio" colSpan={colunas}>
                  {data.itens.length === 0
                    ? "Nada a produzir: nenhum SKU abaixo do mínimo nem pedido de loja pendente."
                    : "Nenhum SKU com esses filtros."}
                </td>
              </tr>
            )}
            {visiveis.map((i) => {
              const marcado = marcados[i.produto] !== undefined;
              return (
                <tr key={i.produto} className={i.critica ? "critica" : ""}>
                  {pode("criar") && (
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`Marcar ${i.codigo}`}
                        checked={marcado}
                        onChange={(e) => marcar(i.produto, e.target.checked ? i.necessidade : null)}
                      />
                    </td>
                  )}
                  <td>
                    {i.codigo}
                    <small>
                      {i.referencia} · {i.subcategoria ?? "sem linha"}
                    </small>
                  </td>
                  <td>{[i.descricao, i.cor, i.tamanho].filter(Boolean).join(" · ")}</td>
                  <td className="numero">{i.saldo}</td>
                  <td className="numero">{i.reservado || ""}</td>
                  <td className="numero">{i.disponivel}</td>
                  <td className="numero">{i.minimo || ""}</td>
                  <td className="numero">{i.em_producao + i.em_faccao || ""}</td>
                  {lojas.map((l) => (
                    <td key={l.id} className="numero">
                      {i.lojas[l.id] || ""}
                    </td>
                  ))}
                  <td className="numero">{i.repor || ""}</td>
                  <td className="numero destaque">
                    {i.necessidade}
                    {i.critica && <span className="etiqueta perigo">crítico</span>}
                  </td>
                  {pode("criar") && (
                    <td className="numero">
                      {marcado && (
                        <input
                          type="number"
                          min={1}
                          aria-label={`Quantidade de ${i.codigo} na OC`}
                          value={marcados[i.produto]}
                          onChange={(e) =>
                            setMarcados((atual) => ({ ...atual, [i.produto]: e.target.value }))
                          }
                        />
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
