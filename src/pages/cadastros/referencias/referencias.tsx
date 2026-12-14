import { mensagemDeErro } from "@/shared";
import { Pencil } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Link, useNavigate } from "react-router";

import { Busca } from "@/components/busca/busca";
import { Paginacao } from "@/components/paginacao/paginacao";

import { POR_PAGINA, useReferencias, type FiltrosReferencias } from "./referencias_api";

import "./referencias.css";

/** Cadastros → Referências: SKUs do SAP agrupados por modelo, com a grade de cores × tamanhos. */
export function Referencias() {
  const navegar = useNavigate();
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState<FiltrosReferencias["status"]>("ativos");
  const [pendentes, setPendentes] = useState(false);
  const [pagina, setPagina] = useState(1);
  const buscaAdiada = useDeferredValue(busca);
  const { data, isPending, isFetching, error } = useReferencias({
    busca: buscaAdiada,
    status,
    pendentes,
    pagina,
  });

  function filtrar<T>(definir: (valor: T) => void) {
    return (valor: T) => {
      definir(valor);
      setPagina(1);
    };
  }

  return (
    <div className="pagina-referencias">
      <div className="filtros">
        <Busca valor={busca} aoMudar={filtrar(setBusca)} placeholder="Buscar por código ou descrição" />
        <select
          aria-label="Situação"
          value={status}
          onChange={(e) => filtrar(setStatus)(e.target.value as FiltrosReferencias["status"])}
        >
          <option value="ativos">Ativas</option>
          <option value="inativos">Inativas</option>
          <option value="">Todas</option>
        </select>
        <label className="campo-check">
          <input
            type="checkbox"
            checked={pendentes}
            onChange={(e) => filtrar(setPendentes)(e.target.checked)}
          />
          Só com grade incompleta
        </label>
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar as referências.")}
        </div>
      )}

      <div className={`cartao tabela-rolagem${isFetching ? " atualizando" : ""}`}>
        <table className="tabela">
          <thead>
            <tr>
              <th className="miniatura" aria-label="Foto" />
              <th>Referência</th>
              <th>Grupo / categoria</th>
              <th>Corporação</th>
              <th>Gênero</th>
              <th className="numero">SKUs</th>
              <th>Grade</th>
              <th className="acoes" aria-label="Ações" />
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
            {data?.count === 0 && (
              <tr>
                <td className="vazio" colSpan={8}>
                  {buscaAdiada || pendentes ? (
                    "Nenhuma referência com esses filtros."
                  ) : (
                    <>
                      Nenhuma referência ainda. Elas nascem em{" "}
                      <Link to="/cadastros/produtos">Produtos do SAP</Link>, juntando os SKUs.
                    </>
                  )}
                </td>
              </tr>
            )}
            {data?.results.map((r) => (
              <tr key={r.id} className={r.ativo ? "" : "inativo"} onClick={() => navegar(String(r.id))}>
                <td className="miniatura">
                  {r.foto_url ? (
                    <img src={r.foto_url} alt="" loading="lazy" />
                  ) : (
                    <span className="sem-foto" />
                  )}
                </td>
                <td>
                  <strong className="codigo">{r.codigo}</strong>
                  <span className="descricao">{r.descricao}</span>
                  {r.subprodutos > 0 && <span className="etiqueta">Conjunto</span>}
                  {r.mae_codigo && (
                    <small className="subgrupo">
                      {r.posicao_rotulo} do conjunto {r.mae_codigo}
                    </small>
                  )}
                </td>
                <td>
                  {r.grupo && <small className="subgrupo">{r.grupo}</small>}
                  {r.categoria ?? <span className="falta">sem categoria</span>}
                  {r.subcategoria && <small className="subgrupo">{r.subcategoria}</small>}
                </td>
                <td>
                  {r.corporacao ?? r.tipo_corporacao ?? "—"}
                  {r.corporacao && r.tipo_corporacao && (
                    <small className="subgrupo">{r.tipo_corporacao}</small>
                  )}
                </td>
                <td>{r.genero_rotulo || "—"}</td>
                <td className="numero">{r.total_skus}</td>
                <td>
                  {r.sem_grade > 0 ? (
                    <span className="etiqueta destaque">{r.sem_grade} sem cor/tamanho</span>
                  ) : (
                    <span className="grade-resumo">
                      {r.cores} {r.cores === 1 ? "cor" : "cores"} × {r.tamanhos}{" "}
                      {r.tamanhos === 1 ? "tamanho" : "tamanhos"}
                    </span>
                  )}
                  {!r.ativo && <span className="etiqueta neutra">Inativa</span>}
                </td>
                <td className="acoes">
                  <Link
                    className="botao botao-secundario botao-pequeno"
                    to={String(r.id)}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Pencil size={14} />
                    Abrir
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Paginacao
        total={data?.count ?? 0}
        porPagina={POR_PAGINA}
        pagina={pagina}
        aoMudar={setPagina}
        rotulo="referências"
      />
    </div>
  );
}
