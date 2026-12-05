import { mensagemDeErro } from "@/shared";
import { useDeferredValue, useState } from "react";
import { Link } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { Busca } from "@/components/busca/busca";
import { Paginacao } from "@/components/paginacao/paginacao";

import { SituacaoSap } from "../produtos/produtos";
import { useGruposSap } from "../produtos/produtos_api";
import { POR_PAGINA, useMateriasPrimas, type FiltrosMateriasPrimas } from "./materias_primas_api";

import "./materias_primas.css";

/** "9.0675" → "R$ 9,0675" (preço de compra pode ter até 4 casas). */
function reais(valor: string | null): string {
  if (valor === null) return "—";
  return Number(valor).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  });
}

function data(iso: string | null): string {
  return iso ? new Date(`${iso}T12:00:00`).toLocaleDateString("pt-BR") : "";
}

/** Cadastros → Matérias-primas: itens do SAP dos grupos trazidos como matéria-prima (só leitura). */
export function MateriasPrimas() {
  const pode = usePermissao("cadastros");
  const veCustos = usePermissao("custos")();
  const [busca, setBusca] = useState("");
  const [grupo, setGrupo] = useState("");
  const [status, setStatus] = useState<FiltrosMateriasPrimas["status"]>("ativos");
  const [pagina, setPagina] = useState(1);
  const buscaAdiada = useDeferredValue(busca);
  const {
    data: resposta,
    isPending,
    isFetching,
    error,
  } = useMateriasPrimas({
    busca: buscaAdiada,
    grupo_sap: grupo,
    status,
    pagina,
  });
  const { data: todosGrupos } = useGruposSap();
  const grupos = todosGrupos?.filter((g) => g.tipo === "materia_prima");

  function filtrar<T>(definir: (valor: T) => void) {
    return (valor: T) => {
      definir(valor);
      setPagina(1);
    };
  }

  return (
    <div className="pagina-materias-primas">
      <SituacaoSap podeSincronizar={pode("editar")} />

      <div className="filtros">
        <Busca
          valor={busca}
          aoMudar={filtrar(setBusca)}
          placeholder="Buscar por código, descrição ou fornecedor"
        />
        <select aria-label="Grupo no SAP" value={grupo} onChange={(e) => filtrar(setGrupo)(e.target.value)}>
          <option value="">Todos os grupos</option>
          {grupos?.map((g) => (
            <option key={g.codigo} value={g.codigo}>
              {g.nome || `Grupo ${g.codigo}`}
            </option>
          ))}
        </select>
        <select
          aria-label="Situação no SAP"
          value={status}
          onChange={(e) => filtrar(setStatus)(e.target.value as FiltrosMateriasPrimas["status"])}
        >
          <option value="ativos">Ativas no SAP</option>
          <option value="inativos">Inativas no SAP</option>
          <option value="">Todas</option>
        </select>
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar as matérias-primas.")}
        </div>
      )}

      <div className={`cartao tabela-rolagem${isFetching ? " atualizando" : ""}`}>
        <table className="tabela">
          <thead>
            <tr>
              <th>Código</th>
              <th>Descrição</th>
              <th>Un.</th>
              {veCustos && <th className="valor">Preço de compra</th>}
              <th>Fornecedor</th>
            </tr>
          </thead>
          <tbody>
            {isPending && (
              <tr>
                <td className="vazio" colSpan={veCustos ? 5 : 4}>
                  Carregando…
                </td>
              </tr>
            )}
            {resposta?.count === 0 && (
              <tr>
                <td className="vazio" colSpan={veCustos ? 5 : 4}>
                  {grupos?.length === 0 ? (
                    <>
                      Nenhum grupo do SAP trazido como matéria-prima. Escolha em{" "}
                      <Link to="/cadastros/grupos-sap">Grupos do SAP</Link>.
                    </>
                  ) : (
                    "Nenhuma matéria-prima com esses filtros."
                  )}
                </td>
              </tr>
            )}
            {resposta?.results.map((m) => (
              <tr key={m.id} className={m.ativo ? "" : "inativo"}>
                <td>
                  <code>{m.codigo}</code>
                </td>
                <td>
                  {m.descricao}
                  {!m.ativo && <span className="etiqueta neutra">Inativa no SAP</span>}
                  <small className="grupo">{m.grupo_sap}</small>
                </td>
                <td>{m.unidade || "—"}</td>
                {veCustos && (
                  <td className="valor">
                    {reais(m.preco_compra)}
                    {m.compra_em && <small>em {data(m.compra_em)}</small>}
                  </td>
                )}
                <td>
                  {m.fornecedor_nome || <span className="falta">sem compra registrada</span>}
                  {m.fornecedor_codigo && <small>{m.fornecedor_codigo}</small>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Paginacao
        total={resposta?.count ?? 0}
        porPagina={POR_PAGINA}
        pagina={pagina}
        aoMudar={setPagina}
        rotulo="matérias-primas"
      />
    </div>
  );
}
