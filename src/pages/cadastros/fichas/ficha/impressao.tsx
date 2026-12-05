import { EyeOff } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import { data, numero, quantidade, reais, type Ficha } from "../fichas_api";
import { MAXIMO_CICLOS } from "./cronoanalise";
import { escolhaInicial, lembrarEscolha, PARTES_IMPRESSAO, type ParteImpressao } from "./impressao_opcoes";

import "./impressao.css";

/** Escolhe o que sai na impressão. Custos começam sempre desmarcados. */
export function JanelaImprimir({
  veCustos,
  aoImprimir,
  aoFechar,
}: {
  /** Sem permissão de ver custos, a opção nem aparece. */
  veCustos: boolean;
  aoImprimir: (partes: Set<ParteImpressao>) => void;
  aoFechar: () => void;
}) {
  const [partes, setPartes] = useState(escolhaInicial);
  const [erro, setErro] = useState<string | null>(null);

  function alternar(parte: ParteImpressao) {
    setPartes((atual) => {
      const novo = new Set(atual);
      if (novo.has(parte)) novo.delete(parte);
      else novo.add(parte);
      return novo;
    });
    setErro(null);
  }

  return (
    <JanelaFormulario
      aberta
      titulo="Imprimir ficha técnica"
      textoSalvar="Imprimir"
      erro={erro}
      aoFechar={aoFechar}
      aoSalvar={() => {
        if (partes.size === 0) return setErro("Escolha pelo menos uma parte.");
        lembrarEscolha(partes);
        aoImprimir(partes);
      }}
    >
      <p className="ajuda-janela">Escolha o que vai sair na impressão.</p>
      <div className="opcoes-impressao">
        {PARTES_IMPRESSAO.filter((p) => veCustos || p.valor !== "custo").map((p) => (
          <label key={p.valor} className={p.valor === "custo" ? "custo" : ""}>
            <input type="checkbox" checked={partes.has(p.valor)} onChange={() => alternar(p.valor)} />
            <span>
              <strong>{p.rotulo}</strong>
              <small>{p.ajuda}</small>
            </span>
          </label>
        ))}
      </div>
      {veCustos && !partes.has("custo") && (
        <p className="aviso-custo">
          <EyeOff size={14} />
          Sem custos: preços, custos e preço sugerido não saem no papel.
        </p>
      )}
    </JanelaFormulario>
  );
}

/** Espera as imagens carregarem (até 5 s) para não sair a ficha sem foto. */
function imagensCarregadas(raiz: HTMLElement): Promise<void> {
  const pendentes = [...raiz.querySelectorAll("img")].filter((img) => !img.complete);
  const todas = Promise.all(
    pendentes.map(
      (img) =>
        new Promise((pronto) => {
          img.addEventListener("load", pronto, { once: true });
          img.addEventListener("error", pronto, { once: true });
        }),
    ),
  ).then(() => undefined);
  return Promise.race([todas, new Promise<void>((pronto) => window.setTimeout(pronto, 5000))]);
}

const minutos = (valor: string | null) => (valor === null ? "—" : `${numero(valor)} min`);

/**
 * Ficha técnica em A4 (modelo de impressão do card HA-125), só com as partes escolhidas. Fica fora da tela:
 * só aparece na impressão. A matriz da cronoanálise sai numa página deitada separada.
 */
export function ImpressaoFicha({
  ficha,
  partes,
  aoTerminar,
}: {
  ficha: Ficha;
  partes: Set<ParteImpressao>;
  aoTerminar: () => void;
}) {
  const raiz = useRef<HTMLDivElement>(null);
  // A ficha pode recarregar enquanto a impressão está aberta: imprime uma vez só.
  const terminar = useRef(aoTerminar);
  useEffect(() => {
    terminar.current = aoTerminar;
  }, [aoTerminar]);

  useEffect(() => {
    let cancelado = false;
    const aoFechar = () => terminar.current();
    window.addEventListener("afterprint", aoFechar, { once: true });
    void imagensCarregadas(raiz.current!).then(() => {
      if (!cancelado) window.print();
    });
    return () => {
      cancelado = true;
      window.removeEventListener("afterprint", aoFechar);
    };
  }, []);

  const ref = ficha.referencia;
  const t = ficha.totais;
  const custo = partes.has("custo") && ficha.ve_custos;
  const tem = (parte: ParteImpressao) => partes.has(parte);
  const campo = (rotulo: string, valor: string, classe = "") => (
    <div className={`campo-impresso ${classe}`}>
      <span>{rotulo}</span>
      <strong>{valor || "—"}</strong>
    </div>
  );
  const algumaDaPrimeira = PARTES_IMPRESSAO.some(
    (p) => p.valor !== "matriz" && p.valor !== "custo" && tem(p.valor),
  );

  const cabecalho = (
    <header>
      <div className="logo">ALIANÇA</div>
      <h1>FICHA TÉCNICA</h1>
      <div className="selo">
        <span>Modelo Profissional Operacional</span>
        <small>atualizada em {data(ficha.atualizado_em)}</small>
      </div>
    </header>
  );

  return createPortal(
    <div className="impressao-ficha" ref={raiz} aria-hidden>
      {(algumaDaPrimeira || custo) && (
        <section className="pagina-retrato">
          {cabecalho}

          {tem("capa") ? (
            <div className="cabecalho">
              {campo("Código do produto (referência)", ref.codigo)}
              {campo("Nome do produto", ref.descricao, "nome")}
              <div className="foto">
                <span>Foto do produto</span>
                {ref.foto_url && <img src={ref.foto_url} alt="" />}
              </div>
              {campo("Gênero", ref.genero)}
              {campo("Grupo", ref.grupo)}
              {campo("Categoria", ref.categoria)}
              {campo("Subcategoria", ref.subcategoria)}
              {campo("Tipo de corporação", ref.tipo_corporacao)}
              {campo("Corporação", ref.corporacao)}
              {campo("Cor", ref.cores.join(", "))}
              {campo("Tamanho / grade", ref.tamanhos.join("/"))}
              {campo("Data da revisão", data(ficha.revisao_em))}
              {campo("Status", `${ficha.status_rotulo} (rev. ${ficha.revisao})`)}
              {campo("Composição", ficha.composicao, "largo")}
            </div>
          ) : (
            <div className="identificacao">
              {campo("Referência", ref.codigo)}
              {campo("Nome do produto", ref.descricao, "nome")}
              {campo("Revisão", `${ficha.revisao} · ${data(ficha.revisao_em)}`)}
            </div>
          )}

          {tem("imagens") && (
            <div className="imagens">
              <div>
                <span>Etiqueta principal</span>
                {ficha.etiqueta_url && <img src={ficha.etiqueta_url} alt="" />}
              </div>
              <div>
                <span>Desenho técnico</span>
                {ficha.desenho_url && <img src={ficha.desenho_url} alt="" />}
              </div>
            </div>
          )}

          {tem("observacoes") && (
            <>
              {campo("Descrição do produto", ficha.descricao, "texto")}
              {campo("Observações", ficha.observacoes, "texto")}
            </>
          )}

          {tem("materias") && (
            <>
              <h2>Consumo de matérias-primas</h2>
              <table>
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Matéria-prima</th>
                    <th>Unidade</th>
                    <th className="numero">Quantidade</th>
                    {custo && <th className="numero">Preço unitário</th>}
                    {custo && <th className="numero">Total</th>}
                  </tr>
                </thead>
                <tbody>
                  {ficha.consumos.length === 0 && (
                    <tr>
                      <td colSpan={custo ? 6 : 4}>—</td>
                    </tr>
                  )}
                  {ficha.consumos.map((c) => (
                    <tr key={c.id}>
                      <td>{c.codigo}</td>
                      <td>{c.descricao}</td>
                      <td>{c.unidade}</td>
                      <td className="numero">{quantidade(c.quantidade)}</td>
                      {custo && (
                        <td className="numero">
                          {c.preco_compra === null ? "Preço não atribuído" : reais(c.preco_compra)}
                        </td>
                      )}
                      {custo && <td className="numero">{reais(c.total ?? "0")}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}

          {tem("fluxo") && (
            <>
              <h2>Fluxo de produção</h2>
              <div className="fluxo">
                {ficha.fluxo.map((etapa, i) => (
                  <Fragment key={etapa.setor}>
                    {i > 0 && <span className="seta">→</span>}
                    <span className="etapa">
                      {i + 1} - {etapa.nome}
                    </span>
                  </Fragment>
                ))}
              </div>
            </>
          )}

          {tem("roteiro") && (
            <>
              <h2>Roteiro operacional</h2>
              <table>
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
                    {custo && <th className="numero">Custo unitário</th>}
                    {custo && <th className="numero">Total</th>}
                  </tr>
                </thead>
                <tbody>
                  {ficha.processos.length === 0 && (
                    <tr>
                      <td colSpan={custo ? 10 : 8}>—</td>
                    </tr>
                  )}
                  {ficha.processos.map((p, i) => (
                    <tr key={p.id}>
                      <td>{i + 1}</td>
                      <td>{p.peca}</td>
                      <td>{p.descricao}</td>
                      <td>{p.setor_nome ?? "—"}</td>
                      <td>{p.maquina_nome ?? "—"}</td>
                      <td className="numero">{minutos(p.tempo_padrao)}</td>
                      <td className="numero">{p.repeticao}</td>
                      <td className="numero">{minutos(p.tempo_total)}</td>
                      {custo && <td className="numero">{reais(p.custo_unitario)}</td>}
                      {custo && <td className="numero">{reais(p.custo_total)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}

          {tem("partes") && (
            <>
              <h2>
                Partes do corte{" "}
                <small>
                  · {t.partes} partes, {t.pecas_por_unidade} peças por unidade
                </small>
              </h2>
              <div className="partes">
                {ficha.partes.map((p) => (
                  <span key={p.id}>
                    {p.parte_nome}
                    <small>×{p.quantidade}</small>
                  </span>
                ))}
              </div>
            </>
          )}

          {custo && (
            <div className="totais">
              {campo("Total de matérias-primas", reais(t.materias_primas))}
              {campo("Total de processos", reais(t.processos))}
              {campo("Custo total do produto", reais(t.custo))}
              {campo("Preço sugerido", reais(t.preco_sugerido))}
            </div>
          )}

          <footer>
            <span>Responsável: ______________________________</span>
            <span>Data: ____/____/______</span>
            <span>Revisão: __________________</span>
          </footer>
        </section>
      )}

      {tem("matriz") && <MatrizCronoanalise ficha={ficha} />}
    </div>,
    document.body,
  );
}

/** A planilha de cronoanálise em página A4 deitada: ciclos em min/seg, tempos e produção. */
function MatrizCronoanalise({ ficha }: { ficha: Ficha }) {
  const sequencia = new Map<string, number>();
  return (
    <section className="pagina-matriz">
      <div className="titulo-matriz">
        <h1>CRONOANÁLISE</h1>
        <span>
          Modelo: <strong>{ficha.referencia.descricao}</strong>
        </span>
        <span>
          Data: <strong>{data(ficha.cronoanalise_em)}</strong>
        </span>
        <span>
          Operadora: <strong>{ficha.cronoanalise_operadora || "—"}</strong>
        </span>
        <span>
          Ritmo: <strong>{numero(ficha.ritmo, 0)}%</strong>
        </span>
        <span>
          Toler.: <strong>{numero(ficha.tolerancia, 0)}%</strong>
        </span>
      </div>
      <table className="matriz">
        <thead>
          <tr>
            <th rowSpan={2}>Parte</th>
            <th rowSpan={2}>Seq</th>
            <th rowSpan={2}>Processo</th>
            <th rowSpan={2}>Máquina</th>
            <th rowSpan={2}>X</th>
            {Array.from({ length: MAXIMO_CICLOS }, (_, i) => (
              <th key={i} colSpan={2} className={i % 2 ? "par" : "impar"}>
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
          </tr>
          <tr>
            {Array.from({ length: MAXIMO_CICLOS }, (_, i) => (
              <Fragment key={i}>
                <th className={i % 2 ? "par" : "impar"}>Min</th>
                <th className={i % 2 ? "par" : "impar"}>Seg</th>
              </Fragment>
            ))}
          </tr>
        </thead>
        <tbody>
          {ficha.processos.map((p) => {
            const seq = (sequencia.get(p.peca) ?? 0) + 1;
            sequencia.set(p.peca, seq);
            return (
              <tr key={p.id} className={p.id === ficha.gargalo ? "gargalo" : ""}>
                <td>{p.peca}</td>
                <td className="numero">{seq}</td>
                <td>{p.descricao}</td>
                <td>{p.maquina_nome ?? ""}</td>
                <td className="numero">{p.repeticao}</td>
                {Array.from({ length: MAXIMO_CICLOS }, (_, i) => {
                  const segundos = p.ciclos[i];
                  const vazio = segundos === null || segundos === undefined;
                  return (
                    <Fragment key={i}>
                      <td className="numero">{vazio ? "" : Math.floor(segundos / 60)}</td>
                      <td className="numero">{vazio ? "" : segundos % 60}</td>
                    </Fragment>
                  );
                })}
                <td className="numero">{numero(p.tempo_medio)}</td>
                <td className="numero">{numero(p.tempo_total)}</td>
                <td className="numero">{numero(p.producao_hora, 1)}</td>
                <td className="numero">{numero(p.producao_dia, 1)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
