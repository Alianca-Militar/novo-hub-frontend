import { ErroApi, mensagemDeErro } from "@/shared";
import { ArrowLeft, Barcode, Pencil, Printer, Settings, Tag, X } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { Confirmacao } from "@/components/confirmacao/confirmacao";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";
import { ConfigurarImpressora } from "@/components/zebra/configurar_impressora";
import {
  imprimirZpl,
  lerConfig,
  mensagemZebra,
  parametrosZpl,
  type TipoEtiqueta,
} from "@/components/zebra/zebra";

import {
  buscarZplEans,
  buscarZplMae,
  CLASSE_STATUS_OP,
  dataHora,
  DESTINOS,
  useCancelarOp,
  useEditarOp,
  useFaccionistasOp,
  useOp,
  type ItemOp,
  type OrdemProducaoDetalhe,
} from "../ordens_producao/ordens_producao_api";
import { CLASSE_STATUS_ENVIO, dataCurta, reais } from "@/pages/outsourcing/outsourcing_api";

import "./op.css";

const rotuloItem = (item: ItemOp) => [item.cor, item.tamanho].filter(Boolean).join(" ");

/** PCP → uma OP: dados, produção em lotes (OP interna), destino, faccionista, pacotes e histórico. */
export function OpPagina() {
  const id = Number(useParams().id);
  const pode = usePermissao("pcp");
  const { data: op, isPending, error } = useOp(id);
  const cancelar = useCancelarOp();
  const editar = useEditarOp();
  const [confirmarCancelar, setConfirmarCancelar] = useState(false);
  const [editandoFaccionista, setEditandoFaccionista] = useState(false);
  const etiquetas = useEtiquetasZebra(id);

  if (isPending) return <p className="carregando-tela">Carregando…</p>;
  if (error || !op) {
    const naoExiste = error instanceof ErroApi && error.status === 404;
    return (
      <div className="alerta-erro" role="alert">
        {naoExiste ? "OP não encontrada." : mensagemDeErro(error, "Não foi possível carregar a OP.")}{" "}
        <Link to="/pcp/ops">Voltar para as ordens de produção</Link>
      </div>
    );
  }

  const podeEditar = pode("editar");
  const produto =
    op.itens.length === 1
      ? `${op.itens[0].codigo} — ${op.itens[0].descricao}`
      : `${op.referencia_codigo} — ${op.referencia_descricao} (${op.itens.length} itens)`;
  const dados: [string, React.ReactNode][] = [
    ["Data", dataHora(op.criada_em)],
    ["OC origem", op.ocs.join(", ") || "—"],
    ["Criado por", op.criada_por ?? "—"],
    ["Produto", produto],
    ["Qtd total", op.pecas],
    ["Etapa", op.setor ?? "—"],
    ["Início / fim da produção", `${dataHora(op.iniciada_em)} → ${dataHora(op.finalizada_em)}`],
    ["Observações", op.observacoes || "—"],
  ];
  // Facção só no outsourcing (é a prevista: a OP pode ser dividida entre várias facções nos envios).
  if (op.destino === "outsourcing") {
    dados.splice(dados.length - 1, 0, [
      "Facção prevista",
      <span className="faccionista">
        {op.faccionista ?? "—"}
        {podeEditar && op.status !== "cancelada" && (
          <button className="botao-link" onClick={() => setEditandoFaccionista(true)}>
            <Pencil size={13} />
            Editar
          </button>
        )}
      </span>,
    ]);
  }
  if (op.conjunto) {
    dados.splice(3, 0, [
      "Conjunto",
      <span>
        {op.conjunto.codigo} · {op.conjunto.descricao} ({op.conjunto.posicao_rotulo.toLowerCase()})
        {op.conjunto.irmas.map((irma) => (
          <span key={irma.id}>
            {" · irmã "}
            <Link to={`/pcp/ops/${irma.id}`}>{irma.codigo}</Link> ({irma.posicao_rotulo.toLowerCase()},{" "}
            {irma.destino_rotulo.toLowerCase()}, {irma.setor ?? irma.status_rotulo})
          </span>
        ))}
      </span>,
    ]);
  }

  return (
    <div className="pagina-op">
      <Link to="/pcp/ops" className="botao-link voltar">
        <ArrowLeft size={16} />
        Voltar
      </Link>

      <section className="cartao bloco">
        <div className="titulo-bloco">
          <h2>
            {op.codigo}
            <span className={`etiqueta ${CLASSE_STATUS_OP[op.status]}`}>{op.status_rotulo}</span>
          </h2>
          <div className="acoes-bloco">
            <Link to={`/pcp/ops/${op.id}/imprimir`} className="botao botao-secundario botao-pequeno">
              <Printer size={14} />
              Imprimir OP
            </Link>
            <button
              className="botao botao-secundario botao-pequeno"
              disabled={etiquetas.enviando !== null}
              onClick={() => etiquetas.imprimir("mae")}
            >
              <Tag size={14} />
              {etiquetas.enviando === "mae" ? "Enviando…" : "Etiqueta mãe"}
            </button>
            <button
              className="botao botao-secundario botao-pequeno"
              disabled={etiquetas.enviando !== null}
              onClick={() => etiquetas.imprimir("ean")}
            >
              <Barcode size={14} />
              {etiquetas.enviando === "ean" ? "Enviando…" : `Etiquetas EAN (${op.pecas})`}
            </button>
            <button
              className="botao botao-secundario botao-pequeno"
              title="Configurar a Zebra deste computador"
              onClick={() => etiquetas.setConfigurando(true)}
            >
              <Settings size={14} />
              Impressora
            </button>
            {podeEditar && op.status === "gerada" && (
              <button className="botao botao-perigo botao-pequeno" onClick={() => setConfirmarCancelar(true)}>
                <X size={14} />
                Cancelar OP
              </button>
            )}
          </div>
        </div>
        {etiquetas.mensagem && (
          <div
            className={etiquetas.mensagem.erro ? "alerta-erro" : "alerta-sucesso"}
            role={etiquetas.mensagem.erro ? "alert" : "status"}
          >
            {etiquetas.mensagem.texto}
          </div>
        )}
        <dl className="dados">
          {dados.map(([rotulo, valor]) => (
            <div
              key={rotulo}
              className={["Observações", "Produto", "Conjunto"].includes(rotulo) ? "largo" : ""}
            >
              <dt>{rotulo}</dt>
              <dd>{valor}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="cartao bloco">
        <h2>Destino da produção</h2>
        <div className="destinos">
          {DESTINOS.map((d) => (
            <label key={d.valor}>
              <input
                type="radio"
                name="destino"
                checked={op.destino === d.valor}
                disabled={!podeEditar || op.status !== "gerada" || editar.isPending}
                onChange={() => editar.mutate({ id: op.id, dados: { destino: d.valor } })}
              />
              {d.valor === "interno" ? "Produção interna" : d.rotulo}
            </label>
          ))}
        </div>
        <p className="ajuda">
          {op.status === "gerada"
            ? "O destino pode mudar até a produção começar."
            : "A produção já começou: o destino não muda mais."}
          {op.destino === "outsourcing" &&
            " No outsourcing, os pacotes saem pela estação de Outsourcing do coletor (cada pacote para uma facção)."}
        </p>
        {editar.error && !editandoFaccionista && (
          <div className="alerta-erro" role="alert">
            {mensagemDeErro(editar.error)}
          </div>
        )}
      </section>

      {op.destino === "outsourcing" && <EnviosDaOp op={op} />}
      <Embalagem op={op} />
      <Pacotes op={op} />

      <section className="cartao bloco">
        <h2>Histórico</h2>
        <ol className="eventos-op">
          {op.eventos.map((e) => (
            <li key={e.id}>
              <span>{dataHora(e.criado_em)}</span>
              <strong>{e.titulo}</strong>
              <small>
                {[e.usuario, e.estacao].filter(Boolean).join(" · ")}
                {!e.ok && e.mensagem && ` — ${e.mensagem}`}
              </small>
            </li>
          ))}
        </ol>
      </section>

      {etiquetas.configurando && (
        <ConfigurarImpressora
          tipos={["mae", "parte"]}
          aoSalvar={() => etiquetas.setConfigurando(false)}
          aoFechar={() => etiquetas.setConfigurando(false)}
        />
      )}

      {editandoFaccionista && <JanelaFaccionista op={op} aoFechar={() => setEditandoFaccionista(false)} />}

      <Confirmacao
        aberta={confirmarCancelar}
        titulo={`Cancelar a ${op.codigo}?`}
        textoConfirmar="Cancelar OP"
        tipo="perigo"
        processando={cancelar.isPending}
        erro={cancelar.error ? mensagemDeErro(cancelar.error) : null}
        aoConfirmar={() => cancelar.mutate(op.id, { onSuccess: () => setConfirmarCancelar(false) })}
        aoCancelar={() => {
          cancelar.reset();
          setConfirmarCancelar(false);
        }}
      >
        <p>A OP sai do kanban e os itens dela voltam a ficar disponíveis para uma nova OP.</p>
        {op.conjunto && op.conjunto.irmas.length > 0 && (
          <p>
            <strong>É uma OP de conjunto:</strong> a irmã {op.conjunto.irmas.map((i) => i.codigo).join(", ")}{" "}
            também é cancelada (as duas voltam juntas).
          </p>
        )}
      </Confirmacao>
    </div>
  );
}

/**
 * Etiquetas da OP na Zebra (ZPL pelo Browser Print): mãe (bobina própria, configuração "mae") e EAN das
 * peças (mesma bobina das etiquetas das partes, configuração "parte").
 */
function useEtiquetasZebra(id: number) {
  const [configurando, setConfigurando] = useState(false);
  const [enviando, setEnviando] = useState<"mae" | "ean" | null>(null);
  const [mensagem, setMensagem] = useState<{ erro: boolean; texto: string } | null>(null);

  async function imprimir(qual: "mae" | "ean") {
    const tipo: TipoEtiqueta = qual === "mae" ? "mae" : "parte";
    const config = lerConfig(tipo);
    setMensagem(null);
    if (config.modo !== "zebra" || !config.dispositivo) {
      setMensagem({
        erro: true,
        texto:
          "Essas etiquetas saem só pela Zebra. Em Impressora, escolha a Zebra (Browser Print) " +
          `na aba "${qual === "mae" ? "Etiqueta mãe" : "Partes e EAN"}".`,
      });
      return;
    }
    setEnviando(qual);
    try {
      const parametros = parametrosZpl(config);
      if (qual === "mae") {
        const { zpl, quantidade } = await buscarZplMae(id, parametros);
        await imprimirZpl(config.dispositivo, zpl);
        setMensagem({
          erro: false,
          texto: `${quantidade} etiqueta(s) mãe enviada(s) para ${config.dispositivo.name}.`,
        });
      } else {
        const { zpl, quantidade, sem_ean } = await buscarZplEans(id, parametros);
        await imprimirZpl(config.dispositivo, zpl);
        const falta = sem_ean.length ? ` Sem EAN no cadastro (não saíram): ${sem_ean.join(", ")}.` : "";
        setMensagem({
          erro: sem_ean.length > 0,
          texto: `${quantidade} etiqueta(s) de EAN enviada(s) para ${config.dispositivo.name}.${falta}`,
        });
      }
    } catch (e) {
      setMensagem({ erro: true, texto: mensagemZebra(e, "Não foi possível imprimir.") });
    } finally {
      setEnviando(null);
    }
  }

  return { configurando, setConfigurando, enviando, mensagem, imprimir };
}

function situacaoCaixa(c: OrdemProducaoDetalhe["embalagem"]["caixas"][number]) {
  if (c.recebida_em) return "no estoque";
  if (c.devolvida_em) return "devolvida pela expedição";
  return c.liberada_em ? "aguardando a expedição" : "aberta na embalagem";
}

/** Embalagem: peças bipadas por item, caixas (aberta e liberadas para a expedição) e o fechamento. */
function Embalagem({ op }: { op: OrdemProducaoDetalhe }) {
  const { embalagem } = op;
  if (!embalagem.desde) return null;
  const embaladas = op.itens.reduce((soma, i) => soma + i.embalada, 0);
  return (
    <section className="cartao bloco embalagem">
      <h2>
        Embalagem{" "}
        <span>
          {embaladas} de {op.pecas} peças embaladas · desde {dataHora(embalagem.desde)}
        </span>
      </h2>
      <ul className="itens-embalagem">
        {op.itens.map((item) => (
          <li key={item.id} className={item.embalada >= item.quantidade ? "completo" : ""}>
            <span>
              {item.codigo} <small>{rotuloItem(item)}</small>
            </span>
            <b>
              {item.embalada}/{item.quantidade}
            </b>
          </li>
        ))}
      </ul>
      {embalagem.caixas.length > 0 && (
        <p>
          <strong>Caixas:</strong>{" "}
          {embalagem.caixas.map((c) => `${c.codigo} (${c.pecas} pç, ${situacaoCaixa(c)})`).join(" · ")}
        </p>
      )}
      {embalagem.fechada_em && (
        <p>
          <strong>Fechada</strong> em {dataHora(embalagem.fechada_em)} por {embalagem.fechada_por ?? "—"}
          {embalagem.perdas.length > 0 &&
            ` · faltaram: ${embalagem.perdas.map((p) => `${p.motivo} ${p.quantidade}`).join(", ")}`}
          {embalagem.observacao && ` · ${embalagem.observacao}`}
        </p>
      )}
    </section>
  );
}

function Pacotes({ op }: { op: OrdemProducaoDetalhe }) {
  const linhas = op.itens.flatMap((item) => item.pacotes.map((p) => ({ item, ...p })));
  return (
    <section className="cartao bloco">
      <h2>
        Pacotes <span>({linhas.length})</span>
      </h2>
      <div className="tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>#</th>
              <th>OC</th>
              <th>SKU</th>
              <th>Pacote</th>
              <th>Código</th>
              <th className="numero">Qtd</th>
            </tr>
          </thead>
          <tbody>
            {linhas.length === 0 && (
              <tr>
                <td className="vazio" colSpan={6}>
                  Sem pacotes.
                </td>
              </tr>
            )}
            {linhas.map((linha, i) => (
              <tr key={`${linha.item.id}-${linha.numero}`}>
                <td>{i + 1}</td>
                <td>{linha.item.oc ?? "—"}</td>
                <td>
                  {linha.item.codigo} <small>{rotuloItem(linha.item)}</small>
                </td>
                <td>
                  Pacote {linha.numero}/{linha.total}
                </td>
                <td className="codigo-pacote">{linha.codigo || "—"}</td>
                <td className="numero">{linha.quantidade}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** OP de outsourcing: para quais facções os pacotes foram, quanto voltou e o valor de cada envio. */
function EnviosDaOp({ op }: { op: OrdemProducaoDetalhe }) {
  const enviados = op.envios.reduce((soma, e) => soma + e.enviadas, 0);
  return (
    <section className="cartao bloco">
      <h2>
        Envios para facções{" "}
        <span>
          {enviados} de {op.pecas} peças enviadas
        </span>
      </h2>
      <div className="tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>Envio</th>
              <th>Facção</th>
              <th>Pacotes</th>
              <th className="numero">Enviadas</th>
              <th className="numero">Boas</th>
              <th>Perdas</th>
              <th className="numero">R$/peça</th>
              <th className="numero">Valor</th>
              <th>Prazo</th>
              <th>Status</th>
              <th aria-label="Romaneio" />
            </tr>
          </thead>
          <tbody>
            {op.envios.length === 0 && (
              <tr>
                <td className="vazio" colSpan={11}>
                  Nenhum pacote saiu para facção ainda.
                </td>
              </tr>
            )}
            {op.envios.map((e) => (
              <tr key={e.id}>
                <td className="codigo-pacote">{e.codigo}</td>
                <td>{e.faccionista.nome}</td>
                <td>
                  {(e.pacotes ?? []).map((p) => `${p.sku || p.produto} ${p.numero}/${p.total}`).join(", ")}
                </td>
                <td className="numero">{e.enviadas}</td>
                <td className="numero">{e.boas}</td>
                <td>{e.perdas.map((p) => `${p.rotulo} ${p.quantidade}`).join(", ") || "—"}</td>
                <td className="numero">{reais(e.valor_unitario)}</td>
                <td className="numero">{reais(e.valor)}</td>
                <td className={e.atrasado ? "atrasado" : ""}>{dataCurta(e.prazo_retorno)}</td>
                <td>
                  <span className={`etiqueta ${CLASSE_STATUS_ENVIO[e.status]}`}>{e.status_rotulo}</span>
                </td>
                <td>
                  {e.status !== "montando" && (
                    <Link to={`/outsourcing/envios/${e.id}/romaneio`} className="botao-link">
                      <Printer size={13} />
                      Romaneio
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function JanelaFaccionista({ op, aoFechar }: { op: OrdemProducaoDetalhe; aoFechar: () => void }) {
  const { data: faccionistas } = useFaccionistasOp();
  const editar = useEditarOp();
  const [escolhido, setEscolhido] = useState<string>(op.faccionista_id ? String(op.faccionista_id) : "");

  return (
    <JanelaFormulario
      aberta
      titulo="Facção prevista da OP"
      textoSalvar="Salvar"
      processando={editar.isPending}
      erro={editar.error ? mensagemDeErro(editar.error) : null}
      aoFechar={aoFechar}
      aoSalvar={() =>
        editar.mutate(
          { id: op.id, dados: { faccionista: escolhido ? Number(escolhido) : null } },
          { onSuccess: aoFechar },
        )
      }
    >
      <div className="campo">
        <label htmlFor="op-faccionista">Faccionista</label>
        <select id="op-faccionista" value={escolhido} onChange={(e) => setEscolhido(e.target.value)}>
          <option value="">— Nenhum —</option>
          {faccionistas?.map((f) => (
            <option key={f.id} value={f.id}>
              {f.nome}
            </option>
          ))}
        </select>
      </div>
    </JanelaFormulario>
  );
}
