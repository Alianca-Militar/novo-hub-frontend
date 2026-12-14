import { ErroApi, mensagemDeErro } from "@/shared";
import { ArrowLeft, CheckCheck, Plus, Printer, Save, Tags, Undo2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { Confirmacao } from "@/components/confirmacao/confirmacao";

import {
  CLASSE_STATUS_OC,
  dataHora,
  useCancelarOc,
  useConferirOc,
  useDesfazerConferencia,
  useOc,
  useSalvarPacotes,
  type ItemOc,
  type OrdemCorteDetalhe,
  type PacotesOc,
} from "../ordens_corte/ordens_corte_api";

import "./oc.css";

/** PCP → uma OC: dados, grade (pedido × cortado), pacotes do corte, conferência e histórico. */
export function OcPagina() {
  const id = Number(useParams().id);
  const pode = usePermissao("pcp");
  const { data: oc, isPending, error } = useOc(id);
  const cancelar = useCancelarOc();
  const [confirmarCancelar, setConfirmarCancelar] = useState(false);

  if (isPending) return <p className="carregando-tela">Carregando…</p>;
  if (error || !oc) {
    const naoExiste = error instanceof ErroApi && error.status === 404;
    return (
      <div className="alerta-erro" role="alert">
        {naoExiste ? "OC não encontrada." : mensagemDeErro(error, "Não foi possível carregar a OC.")}{" "}
        <Link to="/pcp/ocs">Voltar para as ordens de corte</Link>
      </div>
    );
  }

  const cortada = oc.itens.reduce((soma, item) => soma + item.cortada, 0);
  const quem = (em: string | null, por: string | null) => (em ? `${dataHora(em)} por ${por ?? "—"}` : "");
  const dados: [string, string][] = [
    [
      oc.referencias.length > 1 ? "Referências" : "Referência",
      oc.referencias.map((r) => `${r.codigo} · ${r.descricao}`).join("\n"),
    ],
    ["Peças pedidas", String(oc.pecas)],
    ["Peças cortadas", cortada ? String(cortada) : ""],
    ["Criada", quem(oc.criada_em, oc.criada_por)],
    ["Corte iniciado", quem(oc.iniciada_em, oc.iniciada_por)],
    ["Conferida", quem(oc.conferida_em, oc.conferida_por)],
    ["Corte fechado", quem(oc.fechada_em, oc.fechada_por)],
    ["Etiquetas bipadas", oc.etiquetas.total ? `${oc.etiquetas.bipadas} de ${oc.etiquetas.total}` : ""],
    ["Observações", oc.observacoes],
  ];

  return (
    <div className="pagina-oc">
      <Link to="/pcp/ocs" className="botao-link voltar">
        <ArrowLeft size={16} />
        Voltar
      </Link>

      <section className="cartao bloco">
        <div className="titulo-bloco">
          <h2>
            {oc.codigo}
            <span className={`etiqueta ${CLASSE_STATUS_OC[oc.status]}`}>{oc.status_rotulo}</span>
            {oc.conferida_em && oc.status === "em_corte" && (
              <span className="etiqueta sucesso">Conferida</span>
            )}
          </h2>
          <div className="acoes-bloco">
            <Link to={`/pcp/ocs/${oc.id}/imprimir`} className="botao botao-secundario botao-pequeno">
              <Printer size={14} />
              Imprimir OC
            </Link>
            {oc.etiquetas.total > 0 && (
              <Link to={`/pcp/ocs/${oc.id}/etiquetas`} className="botao botao-secundario botao-pequeno">
                <Tags size={14} />
                Etiquetas das partes
              </Link>
            )}
            {pode("editar") && oc.status === "aberta" && (
              <button className="botao botao-perigo botao-pequeno" onClick={() => setConfirmarCancelar(true)}>
                <X size={14} />
                Cancelar OC
              </button>
            )}
          </div>
        </div>

        <dl className="dados">
          {dados.map(([rotulo, valor]) => (
            <div key={rotulo} className={rotulo === "Observações" || rotulo === "Referências" ? "largo" : ""}>
              <dt>{rotulo}</dt>
              <dd>{valor || "—"}</dd>
            </div>
          ))}
        </dl>
      </section>

      {oc.conjunto && <PedidoConjunto oc={oc} />}
      <Grade oc={oc} />
      <Pacotes oc={oc} editavel={pode("editar")} />

      <section className="cartao bloco">
        <h2>Histórico</h2>
        <ol className="eventos-oc">
          {oc.eventos.map((e) => (
            <li key={e.id} className={e.ok ? "" : "recusado"}>
              <span>{dataHora(e.criado_em)}</span>
              <strong>{e.ok ? e.tipo_rotulo : `${e.tipo_rotulo}: recusado`}</strong>
              <small>
                {[e.usuario, e.estacao, e.codigo_lido].filter(Boolean).join(" · ")}
                {!e.ok && e.mensagem && ` — ${e.mensagem}`}
              </small>
            </li>
          ))}
        </ol>
      </section>

      <Confirmacao
        aberta={confirmarCancelar}
        titulo={`Cancelar a ${oc.codigo}?`}
        textoConfirmar="Cancelar OC"
        tipo="perigo"
        processando={cancelar.isPending}
        erro={cancelar.error ? mensagemDeErro(cancelar.error) : null}
        aoConfirmar={() => cancelar.mutate(oc.id, { onSuccess: () => setConfirmarCancelar(false) })}
        aoCancelar={() => {
          cancelar.reset();
          setConfirmarCancelar(false);
        }}
      >
        <p>O corte não vai mais conseguir iniciar esta OC. A OC continua no histórico como cancelada.</p>
      </Confirmacao>
    </div>
  );
}

/** OC de conjunto: o pedido em conjuntos e de que peças cada um é feito (o que o corte corta está na grade). */
function PedidoConjunto({ oc }: { oc: OrdemCorteDetalhe }) {
  const conjunto = oc.conjunto;
  if (!conjunto) return null;
  return (
    <section className="cartao bloco">
      <h2>
        Pedido do conjunto {conjunto.codigo} <span>· {conjunto.conjuntos} conjuntos</span>
      </h2>
      <p className="ajuda">
        {conjunto.descricao}. O corte corta as peças separadas e somadas (grade abaixo); a embalagem forma os
        conjuntos.
      </p>
      <div className="tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>SKU do conjunto</th>
              <th>Cor</th>
              <th>Tamanho</th>
              <th className="numero">Conjuntos</th>
              <th>Parte de cima</th>
              <th>Parte de baixo</th>
            </tr>
          </thead>
          <tbody>
            {conjunto.pedido.map((p) => (
              <tr key={p.produto}>
                <td>{p.produto}</td>
                <td>{p.cor || "—"}</td>
                <td>{p.tamanho || "—"}</td>
                <td className="numero">{p.quantidade}</td>
                <td>{p.cima ? `${p.cima.codigo} (${p.cima.tamanho})` : "—"}</td>
                <td>{p.baixo ? `${p.baixo.codigo} (${p.baixo.tamanho})` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const rotuloItem = (item: ItemOc) => [item.cor, item.tamanho].filter(Boolean).join(" ") || item.codigo;

/** Grade cor × tamanho de cada referência, com o pedido e o cortado (o cortado vem dos pacotes). */
function Grade({ oc }: { oc: OrdemCorteDetalhe }) {
  const teveCorte = oc.itens.some((i) => i.pacotes.length > 0);
  const varias = oc.referencias.length > 1;

  return (
    <section className="cartao bloco">
      <h2>
        Grade <span>{teveCorte ? "(pedido / cortado)" : "(pedido)"}</span>
      </h2>
      {oc.referencias.map((r) => (
        <div key={r.id} className="grade-da-referencia">
          {varias && (
            <h3>
              {r.codigo} <span>{r.descricao}</span>
            </h3>
          )}
          <TabelaGrade itens={oc.itens.filter((i) => i.referencia === r.id)} teveCorte={teveCorte} />
        </div>
      ))}
    </section>
  );
}

function TabelaGrade({ itens, teveCorte }: { itens: ItemOc[]; teveCorte: boolean }) {
  const cores = [...new Set(itens.map((i) => i.cor ?? ""))];
  const tamanhos = [...new Set(itens.map((i) => i.tamanho ?? ""))]; // já vêm na ordem da grade
  const celula = new Map(itens.map((i) => [`${i.cor ?? ""}|${i.tamanho ?? ""}`, i]));

  return (
    <>
      <div className="tabela-rolagem">
        <table className="grade-oc">
          <thead>
            <tr>
              <th>Cor</th>
              {tamanhos.map((t) => (
                <th key={t}>{t || "—"}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cores.map((cor) => (
              <tr key={cor}>
                <th>{cor || "—"}</th>
                {tamanhos.map((tam) => {
                  const item = celula.get(`${cor}|${tam}`);
                  if (!item) return <td key={tam} />;
                  const diferente = teveCorte && item.cortada !== item.quantidade;
                  return (
                    <td key={tam} title={item.codigo}>
                      <strong>{item.quantidade}</strong>
                      {teveCorte && <span className={diferente ? "diferente" : ""}> / {item.cortada}</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** Rascunho dos pacotes: quantidades como texto (o campo pode ficar vazio enquanto digita). */
type Rascunho = Record<number, string[]>;

const rascunhoDe = (oc: OrdemCorteDetalhe): Rascunho =>
  Object.fromEntries(oc.itens.map((i) => [i.id, i.pacotes.map((p) => String(p.quantidade))]));

/** Pacotes do corte por SKU. Lançados com a OC em corte; conferir trava e gera as etiquetas. */
function Pacotes({ oc, editavel: podeEditar }: { oc: OrdemCorteDetalhe; editavel: boolean }) {
  const [rascunho, setRascunho] = useState<Rascunho>(() => rascunhoDe(oc));
  const [aviso, setAviso] = useState<string | null>(null);
  const [confirmarConferir, setConfirmarConferir] = useState(false);
  const [confirmarDesfazer, setConfirmarDesfazer] = useState(false);
  const salvar = useSalvarPacotes();
  const conferir = useConferirOc();
  const desfazer = useDesfazerConferencia();

  const editavel = podeEditar && oc.status === "em_corte" && !oc.conferida_em;
  const salvo = useMemo(() => JSON.stringify(rascunhoDe(oc)), [oc]);
  const alterado = JSON.stringify(rascunho) !== salvo;
  const listaPacotes = Object.values(rascunho).flat();
  const totalCortado = listaPacotes.reduce((soma, v) => soma + (Number(v) || 0), 0);
  const partesDa = new Map(oc.referencias.map((r) => [r.id, r.partes]));
  const etiquetasPrevistas = oc.itens.reduce(
    (soma, item) => soma + (rascunho[item.id]?.length ?? 0) * (partesDa.get(item.referencia)?.length ?? 0),
    0,
  );
  const semPartes = oc.referencias.filter((r) => r.partes.length === 0).map((r) => r.codigo);
  const varias = oc.referencias.length > 1;
  const textoPartes = (partes: { nome: string; quantidade: number }[]) =>
    partes.map((p) => `${p.nome} ×${p.quantidade}`).join(" · ");

  function mudar(item: number, mudanca: (pacotes: string[]) => string[]) {
    setRascunho((atual) => ({ ...atual, [item]: mudanca(atual[item] ?? []) }));
    setAviso(null);
  }

  /** Pacotes para enviar, ou null (com aviso) se algum estiver vazio. */
  function pacotesValidos(): PacotesOc | null {
    if (listaPacotes.some((v) => !Number(v))) {
      setAviso("Todo pacote precisa ter quantidade. Preencha ou remova os pacotes vazios.");
      return null;
    }
    return Object.fromEntries(
      Object.entries(rascunho)
        .filter(([, pacotes]) => pacotes.length > 0)
        .map(([item, pacotes]) => [Number(item), pacotes.map(Number)]),
    );
  }

  const erroAcao = salvar.error ?? conferir.error;

  return (
    <section className="cartao bloco pacotes-oc">
      <div className="titulo-bloco">
        <h2>
          Pacotes do corte <span>({totalCortado} peças)</span>
        </h2>
        {oc.conferida_em && podeEditar && oc.status === "em_corte" && oc.etiquetas.bipadas === 0 && (
          <button className="botao botao-secundario botao-pequeno" onClick={() => setConfirmarDesfazer(true)}>
            <Undo2 size={14} />
            Desfazer conferência
          </button>
        )}
      </div>

      {oc.status === "aberta" && (
        <p className="aviso-aguardando">
          <strong>Aguardando o corte iniciar.</strong> Os pacotes são liberados quando o corte bipar o código{" "}
          {oc.codigo} no coletor (Corte → Iniciar corte).
        </p>
      )}
      {oc.conferida_em && (
        <p className="ajuda">
          Conferida em {dataHora(oc.conferida_em)} por {oc.conferida_por ?? "—"}.{" "}
          {oc.status === "em_corte" &&
            (oc.etiquetas.bipadas === 0
              ? "Para mudar os pacotes, desfaça a conferência (as etiquetas serão geradas de novo)."
              : "O corte já começou a bipar as etiquetas: os pacotes não mudam mais.")}
        </p>
      )}
      {editavel && (
        <p className="ajuda">
          Lance cada pacote cortado. A quantidade pode ser maior ou menor que a pedida, conforme o tecido.{" "}
          Cada pacote gera uma etiqueta por parte da ficha técnica
          {varias ? " da referência dele" : ""}:{" "}
          {oc.referencias
            .filter((r) => r.partes.length > 0)
            .map((r) => (
              <span key={r.id} className="partes-referencia">
                {varias && `${r.codigo}: `}
                <strong>{textoPartes(r.partes)}</strong>
              </span>
            ))}
          {semPartes.length > 0 && (
            <strong className="sem-partes">
              {varias
                ? `A ficha técnica de ${semPartes.join(", ")} ainda não tem as partes do corte: cadastre antes de conferir.`
                : "A ficha técnica desta referência ainda não tem as partes do corte: cadastre antes de conferir."}
            </strong>
          )}
        </p>
      )}

      <div className="skus">
        {oc.itens.map((item, posicao) => {
          const pacotes = rascunho[item.id] ?? [];
          const cortadaItem = pacotes.reduce((soma, v) => soma + (Number(v) || 0), 0);
          if (!editavel && pacotes.length === 0 && oc.status !== "aberta") return null;
          return (
            <div key={item.id} className="sku">
              <header>
                <strong>{rotuloItem(item)}</strong>
                <small>{varias ? `${item.referencia_codigo} · ${item.codigo}` : item.codigo}</small>
                <span>
                  Pedida: <b>{item.quantidade}</b> · Cortada:{" "}
                  <b className={pacotes.length && cortadaItem !== item.quantidade ? "diferente" : ""}>
                    {cortadaItem}
                  </b>
                </span>
              </header>
              {pacotes.length > 0 && (
                <table className="tabela tabela-pacotes">
                  <thead>
                    <tr>
                      <th>Pacote</th>
                      <th>Código</th>
                      <th className="numero">Qtd</th>
                      {editavel && <th aria-label="Remover" />}
                    </tr>
                  </thead>
                  <tbody>
                    {pacotes.map((valor, i) => {
                      // Começo do código das etiquetas: OC (6) + SKU na grade (2) + pacote (2).
                      const codigo = [String(oc.numero).padStart(6, "0"), posicao + 1, i + 1]
                        .map((n) => String(n).padStart(2, "0"))
                        .join(" ");
                      return (
                        <tr key={i}>
                          <td>
                            {i + 1}/{pacotes.length}
                          </td>
                          <td className="codigo-pacote">{codigo}</td>
                          <td className="numero">
                            {editavel ? (
                              <input
                                inputMode="numeric"
                                aria-label={`Quantidade do pacote ${i + 1} de ${rotuloItem(item)}`}
                                value={valor}
                                onChange={(e) =>
                                  mudar(item.id, (atual) =>
                                    atual.map((v, j) => (j === i ? e.target.value.replace(/\D/g, "") : v)),
                                  )
                                }
                              />
                            ) : (
                              valor
                            )}
                          </td>
                          {editavel && (
                            <td className="remover">
                              <button
                                type="button"
                                className="botao-link perigo"
                                tabIndex={-1}
                                aria-label={`Remover o pacote ${i + 1}`}
                                onClick={() => mudar(item.id, (atual) => atual.filter((_, j) => j !== i))}
                              >
                                <X size={14} />
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
              {(editavel || (podeEditar && oc.status === "aberta")) && (
                <button
                  type="button"
                  className="botao botao-secundario botao-pequeno"
                  disabled={!editavel}
                  title={editavel ? undefined : "Liberado quando o corte bipar a OC no coletor"}
                  onClick={() => mudar(item.id, (atual) => [...atual, ""])}
                >
                  <Plus size={14} />
                  Pacote
                </button>
              )}
            </div>
          );
        })}
      </div>

      {(aviso || erroAcao) && (
        <div className="alerta-erro" role="alert">
          {aviso ?? mensagemDeErro(erroAcao)}
        </div>
      )}

      {editavel && (
        <div className="rodape-pacotes">
          {alterado && <span className="nao-salvo">Alterações não salvas</span>}
          <button
            className="botao botao-secundario"
            disabled={!alterado || salvar.isPending}
            onClick={() => {
              const pacotes = pacotesValidos();
              if (pacotes) salvar.mutate({ id: oc.id, dados: pacotes });
            }}
          >
            <Save size={16} />
            {salvar.isPending ? "Salvando…" : "Salvar"}
          </button>
          <button
            className="botao botao-primario"
            disabled={listaPacotes.length === 0 || semPartes.length > 0}
            onClick={() => {
              if (pacotesValidos()) setConfirmarConferir(true);
            }}
          >
            <CheckCheck size={16} />
            Conferir
          </button>
        </div>
      )}

      <Confirmacao
        aberta={confirmarConferir}
        titulo={`Conferir a ${oc.codigo}?`}
        textoConfirmar="Conferir e gerar etiquetas"
        processando={conferir.isPending}
        erro={conferir.error ? mensagemDeErro(conferir.error) : null}
        aoConfirmar={() => {
          const pacotes = pacotesValidos();
          if (pacotes)
            conferir.mutate({ id: oc.id, dados: pacotes }, { onSuccess: () => setConfirmarConferir(false) });
        }}
        aoCancelar={() => {
          conferir.reset();
          setConfirmarConferir(false);
        }}
      >
        <p>
          {totalCortado} peças cortadas (pedido: {oc.pecas}) em {listaPacotes.length} pacote(s). Vão ser
          geradas <strong>{etiquetasPrevistas} etiquetas</strong> de partes para imprimir. Depois de conferir,
          os pacotes só mudam desfazendo a conferência.
        </p>
      </Confirmacao>

      <Confirmacao
        aberta={confirmarDesfazer}
        titulo="Desfazer a conferência?"
        textoConfirmar="Desfazer"
        tipo="perigo"
        processando={desfazer.isPending}
        erro={desfazer.error ? mensagemDeErro(desfazer.error) : null}
        aoConfirmar={() =>
          desfazer.mutate({ id: oc.id, dados: undefined }, { onSuccess: () => setConfirmarDesfazer(false) })
        }
        aoCancelar={() => {
          desfazer.reset();
          setConfirmarDesfazer(false);
        }}
      >
        <p>
          As {oc.etiquetas.total} etiquetas geradas são apagadas e os pacotes voltam a poder ser alterados. Se
          as etiquetas já foram impressas, jogue fora e imprima de novo depois de conferir.
        </p>
      </Confirmacao>
    </section>
  );
}
