import { mensagemDeErro } from "@/shared";
import { Pencil, Printer } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Link, useSearchParams } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { Busca } from "@/components/busca/busca";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";
import { Paginacao } from "@/components/paginacao/paginacao";

import { dataHora, useFaccionistasOp } from "@/pages/pcp/ordens_producao/ordens_producao_api";
import {
  CLASSE_STATUS_ENVIO,
  dataCurta,
  POR_PAGINA,
  reais,
  STATUS_ENVIO,
  useEditarEnvio,
  useEnvios,
  type Envio,
  type FiltrosEnvios,
} from "../outsourcing_api";

import "../outsourcing.css";

/**
 * Produção › Outsourcing › Envios: os envios de pacotes das OPs de outsourcing para as facções (saída bipada na
 * estação de Outsourcing, retorno na embalagem pelo romaneio).
 */
export function Envios() {
  const pode = usePermissao("outsourcing");
  const [parametros] = useSearchParams();
  const [filtros, setFiltros] = useState<FiltrosEnvios>({
    busca: "",
    status: "",
    faccionista: parametros.get("faccionista") ?? "", // vindo do Dashboard
    atrasados: false,
    pagina: 1,
  });
  const buscaAdiada = useDeferredValue(filtros.busca);
  const { data: pagina, isPending, isFetching, error } = useEnvios({ ...filtros, busca: buscaAdiada });
  const { data: faccionistas } = useFaccionistasOp();
  const [editando, setEditando] = useState<Envio | null>(null);

  function filtrar(mudanca: Partial<FiltrosEnvios>) {
    setFiltros((atual) => ({ ...atual, ...mudanca, pagina: 1 }));
  }

  return (
    <div className="pagina-faccoes">
      <p className="ajuda">
        A saída é bipada no coletor (estação de Outsourcing): cada pacote da OP vai para uma facção. Imprima o
        romaneio e mande junto; no retorno, a embalagem bipa o romaneio e o EAN de cada peça.
      </p>

      <div className="filtros">
        <Busca
          valor={filtros.busca}
          aoMudar={(busca) => filtrar({ busca })}
          placeholder="Buscar por envio, OP, referência ou facção"
        />
        <select
          aria-label="Status"
          value={filtros.status}
          onChange={(e) => filtrar({ status: e.target.value as FiltrosEnvios["status"] })}
        >
          <option value="">Todos (menos cancelados)</option>
          {STATUS_ENVIO.map((s) => (
            <option key={s.valor} value={s.valor}>
              {s.rotulo}
            </option>
          ))}
        </select>
        <select
          aria-label="Facção"
          value={filtros.faccionista}
          onChange={(e) => filtrar({ faccionista: e.target.value })}
        >
          <option value="">Todas as facções</option>
          {faccionistas?.map((f) => (
            <option key={f.id} value={f.id}>
              {f.nome}
            </option>
          ))}
        </select>
        <label className="marcar">
          <input
            type="checkbox"
            checked={filtros.atrasados}
            onChange={(e) => filtrar({ atrasados: e.target.checked })}
          />
          Só atrasados
        </label>
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar os envios.")}
        </div>
      )}

      <div className={`cartao tabela-rolagem${isFetching ? " atualizando" : ""}`}>
        <table className="tabela">
          <thead>
            <tr>
              <th>Envio</th>
              <th>Facção</th>
              <th>OP</th>
              <th>Referência</th>
              <th>Tipo</th>
              <th className="numero">Enviadas</th>
              <th className="numero">Boas</th>
              <th className="numero">R$/peça</th>
              <th>Saída</th>
              <th>Prazo</th>
              <th>Status</th>
              <th aria-label="Ações" />
            </tr>
          </thead>
          <tbody>
            {isPending && (
              <tr>
                <td className="vazio" colSpan={12}>
                  Carregando…
                </td>
              </tr>
            )}
            {pagina?.results.length === 0 && (
              <tr>
                <td className="vazio" colSpan={12}>
                  Nenhum envio com esses filtros.
                </td>
              </tr>
            )}
            {pagina?.results.map((envio) => (
              <tr key={envio.id}>
                <td className="codigo">{envio.codigo}</td>
                <td>{envio.faccionista.nome}</td>
                <td>{envio.op ? <Link to={`/pcp/ops/${envio.op.id}`}>{envio.op.codigo}</Link> : "—"}</td>
                <td title={envio.referencia?.descricao}>{envio.referencia?.codigo ?? "—"}</td>
                <td>{envio.tipo_peca || "—"}</td>
                <td className="numero">{envio.enviadas}</td>
                <td className="numero">{envio.status === "retornado" || envio.boas ? envio.boas : "—"}</td>
                <td className="numero">{reais(envio.valor_unitario)}</td>
                <td className="datas">{dataHora(envio.enviado_em)}</td>
                <td className={envio.atrasado ? "atrasado" : ""}>
                  {dataCurta(envio.prazo_retorno)}
                  {envio.atrasado && <small>atrasado</small>}
                </td>
                <td>
                  <span className={`etiqueta ${CLASSE_STATUS_ENVIO[envio.status]}`}>
                    {envio.status_rotulo}
                  </span>
                </td>
                <td className="acoes">
                  {envio.status !== "montando" && envio.status !== "cancelado" && (
                    <Link to={`/outsourcing/envios/${envio.id}/romaneio`} className="botao-link">
                      <Printer size={14} />
                      Romaneio
                    </Link>
                  )}
                  {pode("editar") && envio.status !== "cancelado" && (
                    <button className="botao-link" onClick={() => setEditando(envio)}>
                      <Pencil size={14} />
                      Editar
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
          rotulo="envios"
          aoMudar={(p) => setFiltros((atual) => ({ ...atual, pagina: p }))}
        />
      )}

      {editando && <JanelaEnvio envio={editando} aoFechar={() => setEditando(null)} />}
    </div>
  );
}

/** Correção do envio pelo PCP: tipo de peça, valor por peça, prazo e observações (auditado). */
export function JanelaEnvio({ envio, aoFechar }: { envio: Envio; aoFechar: () => void }) {
  const editar = useEditarEnvio();
  const [tipo, setTipo] = useState(envio.tipo_peca);
  const [valor, setValor] = useState(envio.valor_unitario.replace(".", ","));
  const [prazo, setPrazo] = useState(envio.prazo_retorno);
  const [observacoes, setObservacoes] = useState(envio.observacoes);
  const numero = Number(valor.replace(",", "."));

  return (
    <JanelaFormulario
      aberta
      titulo={`Editar ${envio.codigo} · ${envio.faccionista.nome}`}
      textoSalvar="Salvar"
      processando={editar.isPending}
      erro={editar.error ? mensagemDeErro(editar.error) : null}
      aoFechar={aoFechar}
      aoSalvar={() =>
        !Number.isNaN(numero) &&
        editar.mutate(
          {
            id: envio.id,
            dados: { tipo_peca: tipo, valor_unitario: numero.toFixed(2), prazo_retorno: prazo, observacoes },
          },
          { onSuccess: aoFechar },
        )
      }
    >
      <div className="campo">
        <label htmlFor="envio-tipo">Tipo de peça</label>
        <input id="envio-tipo" maxLength={60} value={tipo} onChange={(e) => setTipo(e.target.value)} />
      </div>
      <div className="campo">
        <label htmlFor="envio-valor">Valor por peça (R$)</label>
        <input
          id="envio-valor"
          inputMode="decimal"
          value={valor}
          onChange={(e) => setValor(e.target.value.replace(/[^\d,.]/g, ""))}
        />
      </div>
      <div className="campo">
        <label htmlFor="envio-prazo">Prazo de retorno</label>
        <input id="envio-prazo" type="date" value={prazo} onChange={(e) => setPrazo(e.target.value)} />
      </div>
      <div className="campo">
        <label htmlFor="envio-obs">Observações</label>
        <input
          id="envio-obs"
          maxLength={300}
          value={observacoes}
          onChange={(e) => setObservacoes(e.target.value)}
        />
      </div>
    </JanelaFormulario>
  );
}
