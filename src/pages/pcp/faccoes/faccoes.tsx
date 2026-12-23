import { mensagemDeErro } from "@/shared";
import { Pencil, Printer } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Link } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { Busca } from "@/components/busca/busca";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";
import { Paginacao } from "@/components/paginacao/paginacao";

import { dataHora, useFaccionistasOp } from "../ordens_producao/ordens_producao_api";
import {
  CLASSE_STATUS_ENVIO,
  dataCurta,
  POR_PAGINA,
  reais,
  STATUS_ENVIO,
  useEditarEnvio,
  useEnvios,
  usePagamento,
  type Envio,
  type FiltrosEnvios,
} from "./faccoes_api";

import "./faccoes.css";

/**
 * PCP → Facções: os envios de pacotes das OPs de outsourcing para as facções (saída bipada na estação de
 * Outsourcing, retorno na embalagem pelo romaneio) e o pagamento (peças boas × valor por peça).
 */
export function Faccoes() {
  const [aba, setAba] = useState<"envios" | "pagamento">("envios");
  return (
    <div className="pagina-faccoes">
      <div className="subabas" role="tablist">
        <button
          role="tab"
          aria-selected={aba === "envios"}
          className={aba === "envios" ? "ativa" : ""}
          onClick={() => setAba("envios")}
        >
          Envios
        </button>
        <button
          role="tab"
          aria-selected={aba === "pagamento"}
          className={aba === "pagamento" ? "ativa" : ""}
          onClick={() => setAba("pagamento")}
        >
          Pagamento
        </button>
      </div>
      {aba === "envios" ? <Envios /> : <PagamentoFaccoes />}
    </div>
  );
}

function Envios() {
  const pode = usePermissao("pcp");
  const [filtros, setFiltros] = useState<FiltrosEnvios>({
    busca: "",
    status: "",
    faccionista: "",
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
    <>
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
                    <Link to={`/pcp/envios/${envio.id}/romaneio`} className="botao-link">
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
    </>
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

function inicioDoMes() {
  const hoje = new Date();
  return new Date(hoje.getFullYear(), hoje.getMonth(), 1).toLocaleDateString("sv-SE");
}

/** Pagamento das facções: envios que voltaram no período, peças boas × valor por peça. */
function PagamentoFaccoes() {
  const [de, setDe] = useState(inicioDoMes);
  const [ate, setAte] = useState(() => new Date().toLocaleDateString("sv-SE"));
  const [faccionista, setFaccionista] = useState("");
  const { data: faccionistas } = useFaccionistasOp();
  const { data, isPending, isFetching, error } = usePagamento(de, ate, faccionista);

  return (
    <>
      <p className="ajuda">
        Envios que voltaram no período (data do fechamento do retorno na embalagem). Paga as peças boas (as
        que foram embaladas); as perdas (defeito, falta…) não entram.
      </p>
      <div className="filtros">
        <label>
          De <input type="date" value={de} onChange={(e) => setDe(e.target.value)} />
        </label>
        <label>
          Até <input type="date" value={ate} onChange={(e) => setAte(e.target.value)} />
        </label>
        <select aria-label="Facção" value={faccionista} onChange={(e) => setFaccionista(e.target.value)}>
          <option value="">Todas as facções</option>
          {faccionistas?.map((f) => (
            <option key={f.id} value={f.id}>
              {f.nome}
            </option>
          ))}
        </select>
        <button className="botao botao-secundario" onClick={() => window.print()}>
          <Printer size={16} />
          Imprimir
        </button>
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar o pagamento.")}
        </div>
      )}
      {isPending && <p className="ajuda">Carregando…</p>}
      {data && data.faccoes.length === 0 && (
        <p className="cartao vazio-pagamento">Nenhum envio voltou nesse período.</p>
      )}

      <div className={`pagamento${isFetching ? " atualizando" : ""}`}>
        {data?.faccoes.map((grupo) => (
          <section key={grupo.faccionista.id} className="cartao faccao">
            <h3>
              {grupo.faccionista.nome}
              <span>
                {grupo.boas} peças boas · <strong>{reais(grupo.valor)}</strong>
              </span>
            </h3>
            <div className="tabela-rolagem">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Envio</th>
                    <th>OP</th>
                    <th>Referência</th>
                    <th>Tipo</th>
                    <th>Retorno</th>
                    <th className="numero">Enviadas</th>
                    <th className="numero">Boas</th>
                    <th>Perdas</th>
                    <th className="numero">R$/peça</th>
                    <th className="numero">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {grupo.envios.map((envio) => (
                    <tr key={envio.id}>
                      <td className="codigo">{envio.codigo}</td>
                      <td>{envio.op?.codigo ?? "—"}</td>
                      <td title={envio.referencia?.descricao}>{envio.referencia?.codigo ?? "—"}</td>
                      <td>{envio.tipo_peca || "—"}</td>
                      <td className="datas">{dataHora(envio.retornado_em)}</td>
                      <td className="numero">{envio.enviadas}</td>
                      <td className="numero">
                        {envio.conjunto ? <span title="Conjunto: conferir manualmente">—</span> : envio.boas}
                      </td>
                      <td>
                        {envio.perdas.length
                          ? envio.perdas.map((p) => `${p.rotulo} ${p.quantidade}`).join(", ")
                          : "—"}
                      </td>
                      <td className="numero">{reais(envio.valor_unitario)}</td>
                      <td className="numero">{reais(envio.valor)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={5}>Total da facção</td>
                    <td className="numero">{grupo.enviadas}</td>
                    <td className="numero">{grupo.boas}</td>
                    <td>{grupo.perdas ? `${grupo.perdas} perdidas` : "—"}</td>
                    <td />
                    <td className="numero">{reais(grupo.valor)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        ))}
        {data && data.faccoes.length > 0 && (
          <p className="total-geral">
            Total do período: {data.total.boas} peças boas · <strong>{reais(data.total.valor)}</strong>
          </p>
        )}
      </div>
    </>
  );
}
