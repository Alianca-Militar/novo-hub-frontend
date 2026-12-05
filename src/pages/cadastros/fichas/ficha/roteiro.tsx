import { ErroApi, mensagemDeErro } from "@/shared";
import { ArrowDown, ArrowUp, Plus, Table2, X } from "lucide-react";
import { Fragment, useEffect, useRef, useState, type InputHTMLAttributes } from "react";

import { useMaquinas } from "../../maquinas/maquinas_api";
import {
  data,
  numero,
  paraDecimal,
  reais,
  useSalvarRoteiro,
  type DadosFicha,
  type Ficha,
  type Processo,
  type Roteiro,
} from "../fichas_api";
import { calcular, ciclosParaSegundos, ciclosParaTela, MAXIMO_CICLOS, type Ciclo } from "./cronoanalise";

/** Uma linha da grade como está na tela (texto digitado). */
interface Linha {
  chave: string;
  id?: number;
  peca: string;
  descricao: string;
  maquina: number | null;
  repeticao: string;
  ciclos: Ciclo[];
  /** Sem ciclos: tempo padrão (total, já com o X) digitado à mão. */
  informado: string;
}

interface Cabecalho {
  ritmo: string;
  tolerancia: string;
  cronoanalise_em: string;
  cronoanalise_operadora: string;
}

let sequenciaChave = 0;
const novaChave = () => `nova-${++sequenciaChave}`;

function linhaDe(p: Processo): Linha {
  return {
    chave: String(p.id),
    id: p.id,
    peca: p.peca,
    descricao: p.descricao,
    maquina: p.maquina,
    repeticao: String(p.repeticao),
    ciclos: ciclosParaTela(p.ciclos),
    informado: p.tempo_informado ? numero(Number(p.tempo_informado) * p.repeticao) : "",
  };
}

function linhaVazia(peca: string): Linha {
  return {
    chave: novaChave(),
    peca,
    descricao: "",
    maquina: null,
    repeticao: "1",
    ciclos: ciclosParaTela([]),
    informado: "",
  };
}

const repeticaoDe = (l: Linha) => Number(l.repeticao) || 1;

function dadosDe(l: Linha): Roteiro["linhas"][number]["dados"] {
  const segundos = ciclosParaSegundos(l.ciclos);
  const informado = Number(paraDecimal(l.informado));
  return {
    peca: l.peca.trim(),
    descricao: l.descricao.trim(),
    maquina: l.maquina,
    repeticao: repeticaoDe(l),
    ciclos: segundos,
    // O backend guarda o tempo de uma execução; na tela digita-se o total (como a planilha mostra).
    tempo_informado: segundos.length === 0 && informado > 0 ? (informado / repeticaoDe(l)).toFixed(2) : null,
  };
}

/** Linha incluída e não preenchida: não é gravada. */
const vazia = (l: Linha) =>
  l.id === undefined &&
  !l.descricao.trim() &&
  l.maquina === null &&
  !l.informado &&
  l.ciclos.every((c) => !c.min && !c.seg);

const cabecalhoDe = (f: Ficha): Cabecalho => ({
  ritmo: numero(f.ritmo, 0),
  tolerancia: numero(f.tolerancia, 0),
  cronoanalise_em: f.cronoanalise_em ?? "",
  cronoanalise_operadora: f.cronoanalise_operadora,
});

const originaisDe = (f: Ficha) =>
  new Map(f.processos.map((p) => [p.id, JSON.stringify(dadosDe(linhaDe(p)))]));

/**
 * Janela de lançamento da cronoanálise, no formato da planilha: cada linha é um processo, os ciclos em min/seg
 * e os tempos e a produção calculados na hora. Amarelo = digitável; rosa = gargalo (processo mais lento).
 * Grava tudo junto no "Salvar roteiro" e fecha.
 */
function JanelaPlanilha({
  ficha,
  podeEditar,
  comLinhaNova,
  aoFechar,
}: {
  ficha: Ficha;
  podeEditar: boolean;
  comLinhaNova: boolean;
  aoFechar: () => void;
}) {
  const { data: maquinas } = useMaquinas();
  const salvar = useSalvarRoteiro(ficha.id);
  const dialogo = useRef<HTMLDialogElement>(null);
  const veCustos = ficha.ve_custos;
  const [linhas, setLinhas] = useState<Linha[]>(() => [
    ...ficha.processos.map(linhaDe),
    ...(comLinhaNova ? [linhaVazia(ficha.processos.at(-1)?.peca ?? "")] : []),
  ]);
  const [removidas, setRemovidas] = useState<number[]>([]);
  const [cabecalho, setCabecalho] = useState<Cabecalho>(() => cabecalhoDe(ficha));
  const [originais] = useState(() => originaisDe(ficha));
  const [erroTela, setErroTela] = useState<string | null>(null);

  useEffect(() => {
    const el = dialogo.current;
    if (el && !el.open) el.showModal();
    // Linha nova: já cai no processo dela (a parte vem repetida da anterior).
    if (comLinhaNova) {
      el?.querySelector<HTMLElement>(`[aria-label="Linha ${ficha.processos.length + 1}: processo"]`)?.focus();
    }
  }, [comLinhaNova, ficha.processos.length]);

  const ritmo = Number(paraDecimal(cabecalho.ritmo)) || 100;
  const tolerancia = Number(paraDecimal(cabecalho.tolerancia)) || 0;
  const valorHora = ficha.totais.valor_hora_homem === null ? null : Number(ficha.totais.valor_hora_homem);
  const custo = (minutos: number | null) =>
    minutos === null || valorHora === null ? null : String((minutos * valorHora) / 60);

  const contas = linhas.map((l) => {
    const informado = Number(paraDecimal(l.informado));
    return calcular(
      ciclosParaSegundos(l.ciclos),
      repeticaoDe(l),
      ritmo,
      tolerancia,
      informado > 0 ? informado / repeticaoDe(l) : null,
    );
  });
  const maior = Math.max(0, ...contas.map((c) => c.tempoTotal ?? 0));
  const tempoProduto = contas.reduce((soma, c) => soma + (c.tempoTotal ?? 0), 0);

  const cabecalhoMudou = JSON.stringify(cabecalho) !== JSON.stringify(cabecalhoDe(ficha));
  const alterada = (l: Linha) => l.id === undefined || originais.get(l.id) !== JSON.stringify(dadosDe(l));
  const ordemTela = linhas.flatMap((l) => (l.id === undefined ? [] : [l.id]));
  const ordemServidor = ficha.processos.map((p) => p.id).filter((id) => !removidas.includes(id));
  const alterado =
    cabecalhoMudou ||
    removidas.length > 0 ||
    ordemTela.join() !== ordemServidor.join() ||
    linhas.some((l) => !vazia(l) && alterada(l));

  function mudar(indice: number, mudanca: Partial<Linha>) {
    setLinhas((atual) => atual.map((l, i) => (i === indice ? { ...l, ...mudanca } : l)));
  }

  function mudarCiclo(indice: number, ciclo: number, campo: keyof Ciclo, valor: string) {
    const limpo = valor.replace(/\D/g, "").slice(0, campo === "seg" ? 2 : 3);
    setLinhas((atual) =>
      atual.map((l, i) =>
        i === indice
          ? { ...l, ciclos: l.ciclos.map((c, j) => (j === ciclo ? { ...c, [campo]: limpo } : c)) }
          : l,
      ),
    );
  }

  function mover(indice: number, delta: number) {
    setLinhas((atual) => {
      const novo = [...atual];
      [novo[indice], novo[indice + delta]] = [novo[indice + delta], novo[indice]];
      return novo;
    });
  }

  function tirar(indice: number) {
    const id = linhas[indice].id;
    if (id !== undefined) setRemovidas((atual) => [...atual, id]);
    setLinhas((atual) => atual.filter((_, i) => i !== indice));
  }

  function incluir() {
    setLinhas((atual) => [...atual, linhaVazia(atual.at(-1)?.peca ?? "")]);
  }

  /** Esc ou "Cancelar": com alterações, pede para salvar ou cancelar de propósito. */
  function fecharComEsc() {
    if (salvar.isPending) return;
    if (alterado)
      setErroTela("Há alterações não salvas: clique em Salvar roteiro ou em Cancelar para descartar.");
    else aoFechar();
  }

  function gravar() {
    const preenchidas = linhas.filter((l) => !vazia(l));
    for (const [i, l] of preenchidas.entries()) {
      if (!l.peca.trim() || !l.descricao.trim())
        return setErroTela(`Linha ${i + 1}: informe a parte (peça) e o processo.`);
      if (l.ciclos.some((c) => Number(c.seg) > 59))
        return setErroTela(`Linha ${i + 1}: segundos vão até 59.`);
    }
    setErroTela(null);
    const novoCabecalho: Partial<DadosFicha> = {
      ritmo: paraDecimal(cabecalho.ritmo),
      tolerancia: paraDecimal(cabecalho.tolerancia),
      cronoanalise_em: cabecalho.cronoanalise_em || null,
      cronoanalise_operadora: cabecalho.cronoanalise_operadora,
    };
    const chaves = preenchidas.map((l) => l.chave);
    salvar.mutate(
      {
        roteiro: {
          cabecalho: cabecalhoMudou ? novoCabecalho : null,
          linhas: preenchidas.map((l) => ({ id: l.id, dados: dadosDe(l), alterada: alterada(l) })),
          removidas,
          ordemAtual: ficha.processos.map((p) => p.id),
        },
        // Linha nova já gravada recebe o id: se outra falhar, não é criada de novo ao tentar outra vez.
        aoGravar: (indice, id) =>
          setLinhas((atual) => atual.map((l) => (l.chave === chaves[indice] ? { ...l, id } : l))),
        aoTirar: (id) => setRemovidas((atual) => atual.filter((r) => r !== id)),
      },
      { onSuccess: aoFechar },
    );
  }

  const erro =
    erroTela ??
    (salvar.error
      ? salvar.error instanceof ErroApi
        ? mensagemDeErro(salvar.error)
        : salvar.error.message
      : null);
  const opcoesMaquina = (atual: number | null) => maquinas?.filter((m) => m.ativo || m.id === atual) ?? [];
  const pecas = [...new Set(linhas.map((l) => l.peca.trim()).filter(Boolean))];
  const sequencia = new Map<string, number>();
  const colunas = 5 + MAXIMO_CICLOS * 2 + 4 + (veCustos ? 1 : 0) + (podeEditar ? 1 : 0);

  const campoCabecalho = (campo: keyof Cabecalho, props: InputHTMLAttributes<HTMLInputElement> = {}) =>
    podeEditar ? (
      <input
        className="digita"
        value={cabecalho[campo]}
        onChange={(e) => {
          const valor = campo === "cronoanalise_operadora" ? e.target.value.toUpperCase() : e.target.value;
          setCabecalho((atual) => ({ ...atual, [campo]: valor }));
        }}
        {...props}
      />
    ) : (
      <span className="valor">{cabecalho[campo] || "—"}</span>
    );

  return (
    <dialog
      ref={dialogo}
      className="janela-planilha cartao roteiro-planilha"
      onCancel={(e) => {
        e.preventDefault();
        fecharComEsc();
      }}
    >
      <div className="titulo-bloco">
        <h2>
          Cronoanálise{" "}
          <span>
            · {ficha.referencia.codigo} · {ficha.referencia.descricao}
          </span>
        </h2>
        <div className="legenda">
          {podeEditar && <span className="amarelo">Amarelo = você digita</span>}
          <span className="rosa">Rosa = processo mais lento (gargalo)</span>
          <button type="button" className="fechar" aria-label="Fechar" onClick={fecharComEsc}>
            <X size={18} />
          </button>
        </div>
      </div>

      <div className="cabecalho-planilha">
        <label className="largo">
          <span>Modelo</span>
          <span className="valor">{ficha.referencia.descricao}</span>
        </label>
        <label>
          <span>Data</span>
          {podeEditar ? (
            campoCabecalho("cronoanalise_em", { type: "date" })
          ) : (
            <span className="valor">
              {cabecalho.cronoanalise_em ? cabecalho.cronoanalise_em.split("-").reverse().join("/") : "—"}
            </span>
          )}
        </label>
        <label className="largo">
          <span>Operadora</span>
          {campoCabecalho("cronoanalise_operadora", { maxLength: 80 })}
        </label>
        <label>
          <span>Ritmo (%)</span>
          {campoCabecalho("ritmo", { inputMode: "decimal" })}
        </label>
        <label>
          <span>Toler. (%)</span>
          {campoCabecalho("tolerancia", { inputMode: "decimal" })}
        </label>
      </div>
      <p className="nota">
        Ritmo {numero(ritmo, 0)}% e tolerância {numero(tolerancia, 0)}%: tempo padrão = tempo médio × ritmo ×
        (1 + tolerância). Ciclo em branco não conta na média.
      </p>

      <div className="tabela-rolagem">
        <table className="planilha">
          <thead>
            <tr>
              <th rowSpan={2}>Parte</th>
              <th rowSpan={2}>Seq</th>
              <th rowSpan={2} className="processo">
                Processo
              </th>
              <th rowSpan={2}>Máquina</th>
              <th rowSpan={2}>X</th>
              {Array.from({ length: MAXIMO_CICLOS }, (_, i) => (
                <th key={i} colSpan={2} className={`ciclo ${i % 2 ? "par" : "impar"}`}>
                  Ciclo {i + 1}
                </th>
              ))}
              <th rowSpan={2} className="resultado">
                Tempo médio (min)
              </th>
              <th rowSpan={2} className="resultado">
                Tempo padrão (min)
              </th>
              <th rowSpan={2} className="resultado">
                Prod. hora
              </th>
              <th rowSpan={2} className="resultado">
                Prod. dia
              </th>
              {veCustos && (
                <th rowSpan={2} className="resultado">
                  Custo
                </th>
              )}
              {podeEditar && <th rowSpan={2} aria-label="Ações" />}
            </tr>
            <tr>
              {Array.from({ length: MAXIMO_CICLOS }, (_, i) => (
                <Fragment key={i}>
                  <th className={`sub ${i % 2 ? "par" : "impar"}`}>Min</th>
                  <th className={`sub ${i % 2 ? "par" : "impar"}`}>Seg</th>
                </Fragment>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.length === 0 && (
              <tr>
                <td className="vazio" colSpan={colunas}>
                  Nenhum processo.{podeEditar && " Clique em “Incluir linha” para lançar a cronoanálise."}
                </td>
              </tr>
            )}
            {linhas.map((l, i) => {
              const c = contas[i];
              const peca = l.peca.trim();
              const seq = (sequencia.get(peca) ?? 0) + 1;
              sequencia.set(peca, seq);
              const gargalo = maior > 0 && c.tempoTotal === maior;
              const semCiclos = l.ciclos.every((ciclo) => !ciclo.min && !ciclo.seg);
              const nomeMaquina = maquinas?.find((m) => m.id === l.maquina)?.nome;
              const rotulo = `Linha ${i + 1}`;
              return (
                <tr
                  key={l.chave}
                  className={gargalo ? "gargalo" : ""}
                  title={gargalo ? "Processo mais lento (gargalo)" : undefined}
                >
                  <td>
                    {podeEditar ? (
                      <input
                        className="digita"
                        list="opcoes-pecas"
                        aria-label={`${rotulo}: parte`}
                        value={l.peca}
                        maxLength={60}
                        onChange={(e) => mudar(i, { peca: e.target.value.toUpperCase() })}
                      />
                    ) : (
                      l.peca
                    )}
                  </td>
                  <td className="num">{seq}</td>
                  <td className="processo">
                    {podeEditar ? (
                      <input
                        className="digita"
                        aria-label={`${rotulo}: processo`}
                        value={l.descricao}
                        maxLength={150}
                        onChange={(e) => mudar(i, { descricao: e.target.value.toUpperCase() })}
                      />
                    ) : (
                      l.descricao
                    )}
                  </td>
                  <td>
                    {podeEditar ? (
                      <select
                        className="digita"
                        aria-label={`${rotulo}: máquina`}
                        value={l.maquina ?? ""}
                        onChange={(e) =>
                          mudar(i, { maquina: e.target.value ? Number(e.target.value) : null })
                        }
                      >
                        <option value="">—</option>
                        {opcoesMaquina(l.maquina).map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.nome}
                          </option>
                        ))}
                      </select>
                    ) : (
                      (nomeMaquina ?? "—")
                    )}
                  </td>
                  <td className="num">
                    {podeEditar ? (
                      <input
                        className="digita curto"
                        inputMode="numeric"
                        aria-label={`${rotulo}: repetição (X)`}
                        value={l.repeticao}
                        onChange={(e) =>
                          mudar(i, { repeticao: e.target.value.replace(/\D/g, "").slice(0, 2) })
                        }
                      />
                    ) : (
                      l.repeticao
                    )}
                  </td>
                  {l.ciclos.map((ciclo, j) =>
                    (["min", "seg"] as const).map((campo) => (
                      <td key={`${j}-${campo}`} className={`num ciclo ${j % 2 ? "par" : "impar"}`}>
                        {podeEditar ? (
                          <input
                            className="digita curto"
                            inputMode="numeric"
                            aria-label={`${rotulo}, ciclo ${j + 1}: ${campo === "min" ? "minutos" : "segundos"}`}
                            aria-invalid={campo === "seg" && Number(ciclo.seg) > 59 ? true : undefined}
                            value={ciclo[campo]}
                            onChange={(e) => mudarCiclo(i, j, campo, e.target.value)}
                          />
                        ) : (
                          ciclo[campo]
                        )}
                      </td>
                    )),
                  )}
                  <td className="num resultado">{c.tempoMedio === null ? "" : numero(c.tempoMedio)}</td>
                  <td className="num resultado">
                    {semCiclos && podeEditar ? (
                      <input
                        className="digita"
                        inputMode="decimal"
                        title="Sem cronoanálise: digite o tempo padrão (min)"
                        placeholder="informar"
                        aria-label={`${rotulo}: tempo padrão informado`}
                        value={l.informado}
                        onChange={(e) => mudar(i, { informado: e.target.value.replace(/[^\d,.]/g, "") })}
                      />
                    ) : c.tempoTotal === null ? (
                      ""
                    ) : (
                      numero(c.tempoTotal)
                    )}
                  </td>
                  <td className="num resultado">
                    {c.producaoHora === null ? "" : numero(c.producaoHora, 1)}
                  </td>
                  <td className="num resultado">{c.producaoDia === null ? "" : numero(c.producaoDia, 1)}</td>
                  {veCustos && (
                    <td className="num resultado">
                      {c.tempoTotal === null ? "" : reais(custo(c.tempoTotal))}
                    </td>
                  )}
                  {podeEditar && (
                    <td className="acoes-linha">
                      <button
                        type="button"
                        aria-label={`Subir ${rotulo}`}
                        disabled={i === 0}
                        onClick={() => mover(i, -1)}
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Descer ${rotulo}`}
                        disabled={i === linhas.length - 1}
                        onClick={() => mover(i, 1)}
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        className="perigo"
                        aria-label={`Tirar ${rotulo}`}
                        onClick={() => tirar(i)}
                      >
                        <X size={13} />
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
          {linhas.length > 0 && (
            <tfoot>
              <tr>
                <td colSpan={5 + MAXIMO_CICLOS * 2 + 1}>Total do produto</td>
                <td className="num">{numero(tempoProduto)}</td>
                <td className="num">{tempoProduto ? numero(60 / tempoProduto, 1) : ""}</td>
                <td className="num">{tempoProduto ? numero(480 / tempoProduto, 1) : ""}</td>
                {veCustos && <td className="num">{reais(custo(tempoProduto))}</td>}
                {podeEditar && <td />}
              </tr>
            </tfoot>
          )}
        </table>
        <datalist id="opcoes-pecas">
          {pecas.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
      </div>

      {veCustos && valorHora === null && (
        <p className="nota">Custo em branco: cadastre o valor da hora-homem em Cadastros → Máquinas.</p>
      )}

      {podeEditar && (
        <div className="barra-roteiro">
          <button type="button" className="botao botao-secundario botao-pequeno" onClick={incluir}>
            <Plus size={14} />
            Incluir linha
          </button>
          <div className="salvar">
            {erro ? (
              <span className="erro-campo" role="alert">
                {erro}
              </span>
            ) : (
              <span className="estado">
                {alterado ? "Alterações não salvas" : salvar.isSuccess ? "Salvo." : ""}
              </span>
            )}
            <button
              type="button"
              className="botao botao-secundario botao-pequeno"
              disabled={salvar.isPending}
              onClick={aoFechar}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="botao botao-primario botao-pequeno"
              disabled={!alterado || salvar.isPending}
              onClick={gravar}
            >
              {salvar.isPending ? "Salvando…" : "Salvar roteiro"}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}

const minutos = (valor: string | null) => (valor === null ? "—" : `${numero(valor)} min`);

/**
 * Roteiro operacional na ficha: os processos com setor, máquina, tempos e custo. O lançamento é na planilha de
 * cronoanálise ("Incluir" / "Editar cronoanálise"), numa janela.
 */
export function SecaoRoteiro({ ficha, podeEditar }: { ficha: Ficha; podeEditar: boolean }) {
  // null = fechada; "editar" = abre a planilha; "incluir" = abre já com uma linha nova.
  const [planilha, setPlanilha] = useState<"editar" | "incluir" | null>(null);
  const veCustos = ficha.ve_custos;
  const processos = ficha.processos;
  const colunas = 8 + (veCustos ? 2 : 0);

  return (
    <section className="cartao bloco">
      <div className="titulo-bloco">
        <h2>
          Roteiro operacional <span>· {processos.length}</span>
        </h2>
        <div className="acoes-bloco">
          {(processos.length > 0 || podeEditar) && (
            <button className="botao botao-secundario botao-pequeno" onClick={() => setPlanilha("editar")}>
              <Table2 size={14} />
              {podeEditar ? "Editar cronoanálise" : "Ver cronoanálise"}
            </button>
          )}
          {podeEditar && (
            <button className="botao botao-secundario botao-pequeno" onClick={() => setPlanilha("incluir")}>
              <Plus size={14} />
              Incluir
            </button>
          )}
        </div>
      </div>

      <p className="resumo-crono">
        Cronoanálise: ritmo <strong>{numero(ficha.ritmo, 0)}%</strong> · tolerância{" "}
        <strong>{numero(ficha.tolerancia, 0)}%</strong>
        {ficha.cronoanalise_em && <> · {data(ficha.cronoanalise_em)}</>}
        {ficha.cronoanalise_operadora && <> · {ficha.cronoanalise_operadora}</>}
      </p>

      <div className="tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>Ordem</th>
              <th>Peça</th>
              <th>Processo</th>
              <th>Setor</th>
              <th>Máquina</th>
              <th className="numero">Tempo padrão</th>
              <th className="numero">Repetição</th>
              <th className="numero">Tempo total</th>
              {veCustos && <th className="numero">Custo unitário</th>}
              {veCustos && <th className="numero">Total</th>}
            </tr>
          </thead>
          <tbody>
            {processos.length === 0 && (
              <tr>
                <td className="vazio" colSpan={colunas}>
                  Nenhum processo.{podeEditar && " Clique em “Incluir” para lançar a cronoanálise."}
                </td>
              </tr>
            )}
            {processos.map((p, i) => (
              <tr key={p.id} className={p.id === ficha.gargalo ? "gargalo" : ""}>
                <td>{i + 1}</td>
                <td>{p.peca}</td>
                <td>{p.descricao}</td>
                <td>{p.setor_nome ?? "—"}</td>
                <td>{p.maquina_nome ?? "—"}</td>
                <td className="numero">
                  {p.tempo_padrao === null ? (
                    <span className="falta">Sem tempo</span>
                  ) : (
                    minutos(p.tempo_padrao)
                  )}
                </td>
                <td className="numero">{p.repeticao}</td>
                <td className="numero">{minutos(p.tempo_total)}</td>
                {veCustos && <td className="numero">{reais(p.custo_unitario)}</td>}
                {veCustos && <td className="numero">{reais(p.custo_total)}</td>}
              </tr>
            ))}
          </tbody>
          {processos.length > 0 && (
            <tfoot>
              <tr>
                <td colSpan={7}>Total</td>
                <td className="numero">{minutos(ficha.totais.tempo_total)}</td>
                {veCustos && <td />}
                {veCustos && <td className="numero">{reais(ficha.totais.processos)}</td>}
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {planilha && (
        <JanelaPlanilha
          ficha={ficha}
          podeEditar={podeEditar}
          comLinhaNova={planilha === "incluir"}
          aoFechar={() => setPlanilha(null)}
        />
      )}
    </section>
  );
}
