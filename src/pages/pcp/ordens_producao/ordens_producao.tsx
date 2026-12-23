import { mensagemDeErro } from "@/shared";
import { Plus } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Link, useNavigate } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { Busca } from "@/components/busca/busca";
import { Confirmacao } from "@/components/confirmacao/confirmacao";
import { Paginacao } from "@/components/paginacao/paginacao";

import {
  CLASSE_STATUS_OP,
  data,
  POR_PAGINA,
  STATUS_OP,
  useCancelarOp,
  useOps,
  type FiltrosOps,
  type OrdemProducao,
} from "./ordens_producao_api";

import "./ordens_producao.css";

/** PCP → Ordens de produção: OPs geradas a partir dos itens conferidos das OCs. */
export function OrdensProducao() {
  const pode = usePermissao("pcp");
  const [filtros, setFiltros] = useState<FiltrosOps>({ busca: "", status: "", pagina: 1 });
  const buscaAdiada = useDeferredValue(filtros.busca);
  const { data: pagina, isPending, isFetching, error } = useOps({ ...filtros, busca: buscaAdiada });
  const cancelar = useCancelarOp();
  const [cancelando, setCancelando] = useState<OrdemProducao | null>(null);
  const navegar = useNavigate();

  function filtrar(mudanca: Partial<FiltrosOps>) {
    setFiltros((atual) => ({ ...atual, ...mudanca, pagina: 1 }));
  }

  return (
    <div className="pagina-ordens-producao">
      <div className="topo">
        <p>
          A OP junta itens conferidos de uma ou mais OCs da mesma referência. Ao ser gerada, entra no Estoque
          1.
        </p>
        {pode("criar") && (
          <Link to="/pcp/ops/nova" className="botao botao-primario">
            <Plus size={16} />
            Nova OP
          </Link>
        )}
      </div>

      <div className="filtros">
        <Busca
          valor={filtros.busca}
          aoMudar={(busca) => filtrar({ busca })}
          placeholder="Buscar por OP, OC ou referência"
        />
        <select
          aria-label="Status"
          value={filtros.status}
          onChange={(e) => filtrar({ status: e.target.value as FiltrosOps["status"] })}
        >
          <option value="">Todos os status</option>
          {STATUS_OP.map((s) => (
            <option key={s.valor} value={s.valor}>
              {s.rotulo}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar as ordens de produção.")}
        </div>
      )}

      <div className={`cartao tabela-rolagem${isFetching ? " atualizando" : ""}`}>
        <table className="tabela">
          <thead>
            <tr>
              <th>Código</th>
              <th>Data</th>
              <th>Produto</th>
              <th>OC origem</th>
              <th className="numero">Qtd</th>
              <th>Status</th>
              <th>Início / Fim</th>
              <th>Destino</th>
              <th>Facção</th>
              <th aria-label="Ações" />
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
            {pagina?.results.length === 0 && (
              <tr>
                <td className="vazio" colSpan={10}>
                  {filtros.busca || filtros.status
                    ? "Nenhuma OP com esses filtros."
                    : "Nenhuma OP gerada ainda."}
                </td>
              </tr>
            )}
            {pagina?.results.map((op) => (
              <tr key={op.id} onClick={() => navegar(`/pcp/ops/${op.id}`)}>
                <td className="codigo">{op.codigo}</td>
                <td>{data(op.criada_em)}</td>
                <td title={op.referencia_descricao}>{op.produto}</td>
                <td>{op.ocs.join(", ") || "—"}</td>
                <td className="numero">{op.pecas}</td>
                <td>
                  <span className={`etiqueta ${CLASSE_STATUS_OP[op.status]}`}>{op.status_rotulo}</span>
                  {op.setor && <small className="etapa">{op.setor}</small>}
                </td>
                <td className="datas">
                  {data(op.iniciada_em)} → {data(op.finalizada_em)}
                </td>
                <td>{op.destino_rotulo}</td>
                <td>{op.destino === "outsourcing" ? (op.faccionista ?? "—") : ""}</td>
                <td className="acoes">
                  {pode("editar") && op.status === "gerada" && (
                    <button
                      className="botao-link perigo"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCancelando(op);
                      }}
                    >
                      Cancelar
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagina && (
        <Paginacao
          pagina={filtros.pagina}
          total={pagina.count}
          porPagina={POR_PAGINA}
          rotulo="OPs"
          aoMudar={(p) => setFiltros((atual) => ({ ...atual, pagina: p }))}
        />
      )}

      <Confirmacao
        aberta={cancelando !== null}
        titulo={`Cancelar a ${cancelando?.codigo ?? "OP"}?`}
        textoConfirmar="Cancelar OP"
        tipo="perigo"
        processando={cancelar.isPending}
        erro={cancelar.error ? mensagemDeErro(cancelar.error) : null}
        aoConfirmar={() =>
          cancelando && cancelar.mutate(cancelando.id, { onSuccess: () => setCancelando(null) })
        }
        aoCancelar={() => {
          cancelar.reset();
          setCancelando(null);
        }}
      >
        <p>A OP sai do kanban e os itens dela voltam a ficar disponíveis para uma nova OP.</p>
      </Confirmacao>
    </div>
  );
}
