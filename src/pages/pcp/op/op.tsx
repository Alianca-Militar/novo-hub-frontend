import { ErroApi, mensagemDeErro } from "@/shared";
import { ArrowLeft, Pencil, Printer, X } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { Confirmacao } from "@/components/confirmacao/confirmacao";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import {
  CLASSE_STATUS_OP,
  dataHora,
  DESTINOS,
  useCancelarOp,
  useEditarOp,
  useFaccionistasOp,
  useOp,
  useRegistrarProducao,
  type ItemOp,
  type OrdemProducaoDetalhe,
} from "../ordens_producao/ordens_producao_api";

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
    [
      "Faccionista",
      <span className="faccionista">
        {op.faccionista ?? "—"}
        {podeEditar && op.status !== "cancelada" && (
          <button className="botao-link" onClick={() => setEditandoFaccionista(true)}>
            <Pencil size={13} />
            Editar
          </button>
        )}
      </span>,
    ],
    ["Observações", op.observacoes || "—"],
  ];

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
            {podeEditar && op.status === "gerada" && (
              <button className="botao botao-perigo botao-pequeno" onClick={() => setConfirmarCancelar(true)}>
                <X size={14} />
                Cancelar OP
              </button>
            )}
          </div>
        </div>
        <dl className="dados">
          {dados.map(([rotulo, valor]) => (
            <div key={rotulo} className={rotulo === "Observações" || rotulo === "Produto" ? "largo" : ""}>
              <dt>{rotulo}</dt>
              <dd>{valor}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Producao op={op} podeEditar={podeEditar} />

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
        </p>
        {editar.error && !editandoFaccionista && (
          <div className="alerta-erro" role="alert">
            {mensagemDeErro(editar.error)}
          </div>
        )}
      </section>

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
      </Confirmacao>
    </div>
  );
}

/** Produção em lotes por item (só OP interna; na de outsourcing a produção vem do retorno da facção). */
function Producao({ op, podeEditar }: { op: OrdemProducaoDetalhe; podeEditar: boolean }) {
  const registrar = useRegistrarProducao();
  const [lotes, setLotes] = useState<Record<number, string>>({});
  const [encerrando, setEncerrando] = useState<ItemOp | null>(null);
  const produzida = op.itens.reduce((soma, i) => soma + i.produzida, 0);
  const aberta = podeEditar && (op.status === "gerada" || op.status === "em_producao");

  function lancar(item: ItemOp, quantidade: number, encerrar = false, aoTerminar?: () => void) {
    registrar.mutate(
      { id: op.id, dados: { item: item.id, quantidade, encerrar } },
      {
        onSuccess: () => {
          setLotes((atual) => ({ ...atual, [item.id]: "" }));
          aoTerminar?.();
        },
      },
    );
  }

  return (
    <section className="cartao bloco producao">
      <h2>
        Produção{" "}
        <span>
          Produzido {produzida} de {op.pecas}
        </span>
      </h2>

      {op.destino === "outsourcing" ? (
        <p className="ajuda">OP de outsourcing: a produção é registrada no retorno da facção.</p>
      ) : (
        <>
          <p className="ajuda">
            Informe quanto ficou pronto de cada item (pode ser em lotes). O produzido já fica disponível para
            a conferência do estoque; o restante continua em produção.
          </p>
          <ul className="itens-producao">
            {op.itens.map((item) => {
              const restante = item.quantidade - item.produzida;
              const lote = lotes[item.id] ?? "";
              return (
                <li key={item.id}>
                  <div className="item">
                    <strong>
                      {item.codigo} {item.descricao}
                    </strong>
                    <small>{rotuloItem(item)}</small>
                    <span>
                      Produzido <b>{item.produzida}</b> de {item.quantidade}
                      {item.encerrada
                        ? restante > 0
                          ? ` · encerrado com ${restante} faltando`
                          : " · completo"
                        : ` (${restante} em produção)`}
                    </span>
                  </div>
                  {aberta && !item.encerrada && (
                    <div className="acoes-item">
                      <input
                        inputMode="numeric"
                        placeholder="qtd"
                        aria-label={`Quantidade produzida de ${item.codigo}`}
                        value={lote}
                        onChange={(e) =>
                          setLotes((atual) => ({ ...atual, [item.id]: e.target.value.replace(/\D/g, "") }))
                        }
                      />
                      <button
                        className="botao botao-secundario botao-pequeno"
                        disabled={!Number(lote) || registrar.isPending}
                        onClick={() => lancar(item, Number(lote))}
                      >
                        Registrar lote
                      </button>
                      <button
                        className="botao botao-primario botao-pequeno"
                        disabled={registrar.isPending}
                        onClick={() => lancar(item, restante)}
                      >
                        Produzir tudo ({restante})
                      </button>
                      <button
                        className="botao-link perigo"
                        disabled={registrar.isPending}
                        onClick={() => setEncerrando(item)}
                      >
                        Encerrar produção
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {registrar.error && !encerrando && (
            <div className="alerta-erro" role="alert">
              {mensagemDeErro(registrar.error)}
            </div>
          )}
        </>
      )}

      <Confirmacao
        aberta={encerrando !== null}
        titulo="Encerrar a produção deste item?"
        textoConfirmar="Encerrar"
        tipo="perigo"
        processando={registrar.isPending}
        erro={registrar.error ? mensagemDeErro(registrar.error) : null}
        aoConfirmar={() => encerrando && lancar(encerrando, 0, true, () => setEncerrando(null))}
        aoCancelar={() => {
          registrar.reset();
          setEncerrando(null);
        }}
      >
        {encerrando && (
          <p>
            {encerrando.codigo}: produzido {encerrando.produzida} de {encerrando.quantidade}.{" "}
            {encerrando.quantidade - encerrando.produzida > 0 &&
              `As ${encerrando.quantidade - encerrando.produzida} peças que faltam ficam registradas como falta. `}
            Depois de encerrado, o item não recebe mais lotes.
          </p>
        )}
      </Confirmacao>
    </section>
  );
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

function JanelaFaccionista({ op, aoFechar }: { op: OrdemProducaoDetalhe; aoFechar: () => void }) {
  const { data: faccionistas } = useFaccionistasOp();
  const editar = useEditarOp();
  const [escolhido, setEscolhido] = useState<string>(op.faccionista_id ? String(op.faccionista_id) : "");

  return (
    <JanelaFormulario
      aberta
      titulo="Faccionista da OP"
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
