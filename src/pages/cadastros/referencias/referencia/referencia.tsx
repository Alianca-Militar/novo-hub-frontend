import { ErroApi, errosDosCampos, mensagemDeErro } from "@/shared";
import { ArrowLeft, Copy, History, ImagePlus, Plus, Trash2, Unlink } from "lucide-react";
import { useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, NavLink, useParams } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { useSessao } from "@/auth/use_sessao";
import { Confirmacao } from "@/components/confirmacao/confirmacao";
import { Interruptor } from "@/components/interruptor/interruptor";

import {
  useComposicao,
  useDesvincular,
  useEnviarFoto,
  useOpcoesProduto,
  useReferencia,
  useRemoverFoto,
  useSalvarReferencia,
  type DadosReferencia,
  type Conjunto,
  type Genero,
  type Referencia,
  type SkuConjunto,
} from "../referencias_api";

import "./referencia.css";

/** Mesma ordem da grade do backend (Tamanho.chave_ordem): numéricos, depois PP, P, M, G... */
const TAMANHOS_LETRA = [
  "RN",
  "PP",
  "P",
  "M",
  "G",
  "GG",
  "XG",
  "EG",
  "XGG",
  "EGG",
  "G1",
  "G2",
  "G3",
  "G4",
  "UN",
];

function compararTamanhos(a: string, b: string): number {
  // Tamanho de conjunto ("G/44"): depois dos simples, pela parte de cima e depois a de baixo.
  if (a.includes("/") || b.includes("/")) {
    if (!a.includes("/")) return -1;
    if (!b.includes("/")) return 1;
    const [a1, a2 = ""] = a.split("/");
    const [b1, b2 = ""] = b.split("/");
    return compararTamanhos(a1, b1) || compararTamanhos(a2, b2);
  }
  const chave = (t: string): [number, number, string] => {
    const numero = Number(t.replace(",", "."));
    if (t !== "" && !Number.isNaN(numero)) return [0, numero, t];
    const letra = TAMANHOS_LETRA.indexOf(t);
    return letra >= 0 ? [1, letra, t] : [2, 0, t];
  };
  const [ca, cb] = [chave(a), chave(b)];
  return ca[0] - cb[0] || ca[1] - cb[1] || ca[2].localeCompare(cb[2]);
}

const normalizar = (texto: string) => texto.replace(/\s+/g, " ").trim().toUpperCase();

/** "35,9" ou "35.90" → "35.90"; vazio → "" (sem custo). */
function normalizarValor(texto: string): string {
  const limpo = texto.trim().replace(",", ".");
  if (limpo === "") return "";
  const numero = Number(limpo);
  return Number.isNaN(numero) ? limpo : numero.toFixed(2);
}

function reais(valor: string | null): string {
  if (valor === null) return "—";
  return Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** Cadastros → Referências → uma referência: dados que o SAP não tem e a grade dos SKUs. */
export function ReferenciaPagina() {
  const id = Number(useParams().id);
  const { data: referencia, isPending, error } = useReferencia(id);

  if (isPending) return <p className="carregando-tela">Carregando…</p>;
  if (error || !referencia) {
    const naoExiste = error instanceof ErroApi && error.status === 404;
    return (
      <div className="alerta-erro" role="alert">
        {naoExiste
          ? "Referência não encontrada."
          : mensagemDeErro(error, "Não foi possível carregar a referência.")}{" "}
        <Link to="/cadastros/referencias">Voltar para as referências</Link>
      </div>
    );
  }

  // Recomeça o formulário só quando o conteúdo salvo muda (não a cada recarga da consulta).
  const versao = [
    referencia.atualizado_em,
    ...referencia.produtos.map((p) => `${p.id}:${p.cor}:${p.tamanho}:${p.custo}`),
  ];
  return <FormularioReferencia key={versao.join("|")} referencia={referencia} />;
}

type Grade = Record<number, { cor: string; tamanho: string; custo: string }>;

function gradeDe(referencia: Referencia): Grade {
  return Object.fromEntries(
    referencia.produtos.map((p) => [
      p.id,
      { cor: p.cor ?? "", tamanho: p.tamanho ?? "", custo: p.custo ?? "" },
    ]),
  );
}

function dadosDe(r: Referencia): Omit<DadosReferencia, "produtos"> {
  return {
    descricao: r.descricao,
    grupo: r.grupo,
    categoria: r.categoria,
    subcategoria: r.subcategoria,
    tipo_corporacao: r.tipo_corporacao,
    corporacao: r.corporacao,
    genero: r.genero,
    descricao_resumida: r.descricao_resumida,
    observacoes: r.observacoes,
    ativo: r.ativo,
    b2b: r.b2b,
    b2c: r.b2c,
    personalizacao: r.personalizacao,
  };
}

/**
 * Dropdown de uma tabela auxiliar (Cadastros → Tabelas auxiliares). Valor que não está mais na lista (item
 * desativado) continua aparecendo, marcado, para a referência não perder o que já tinha.
 */
function CampoTabela({
  id,
  rotulo,
  valor,
  opcoes,
  desabilitado,
  erro,
  aoMudar,
}: {
  id: string;
  rotulo: string;
  valor: string;
  opcoes: string[];
  desabilitado: boolean;
  erro: ReactNode;
  aoMudar: (valor: string) => void;
}) {
  const fora = valor !== "" && !opcoes.includes(valor);
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <select
        id={id}
        value={valor}
        disabled={desabilitado}
        onChange={(e) => aoMudar(e.target.value)}
        aria-invalid={erro ? true : undefined}
      >
        <option value="">—</option>
        {fora && <option value={valor}>{valor} (desativado)</option>}
        {opcoes.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      {erro}
    </div>
  );
}

function FormularioReferencia({ referencia }: { referencia: Referencia }) {
  const pode = usePermissao("cadastros");
  const { usuario } = useSessao();
  const podeEditar = pode("editar");
  const { data: opcoes } = useOpcoesProduto();
  const salvar = useSalvarReferencia(referencia.id);
  const desvincular = useDesvincular(referencia.id);

  const original = useMemo(() => gradeDe(referencia), [referencia]);
  const [dados, setDados] = useState(() => dadosDe(referencia));
  const [grade, setGrade] = useState<Grade>(original);
  const [marcados, setMarcados] = useState<Set<number>>(new Set());
  const [confirmarDesvincular, setConfirmarDesvincular] = useState(false);
  const [salvo, setSalvo] = useState(false);

  const erros = errosDosCampos(salvar.error);
  const erroGeral =
    erros.produtos ?? (salvar.error && Object.keys(erros).length === 0 ? mensagemDeErro(salvar.error) : null);

  const gradeAlterada = referencia.produtos.filter(
    (p) =>
      normalizar(grade[p.id].cor) !== original[p.id].cor ||
      normalizar(grade[p.id].tamanho) !== original[p.id].tamanho ||
      normalizarValor(grade[p.id].custo) !== original[p.id].custo,
  );
  const alterado = gradeAlterada.length > 0 || JSON.stringify(dados) !== JSON.stringify(dadosDe(referencia));
  const subcategorias =
    opcoes?.categorias.find((c) => c.nome === normalizar(dados.categoria))?.subcategorias ?? [];
  const corporacoes =
    opcoes?.tipos_corporacao.find((t) => t.nome === normalizar(dados.tipo_corporacao))?.corporacoes ?? [];
  const primeiroCusto = referencia.produtos.map((p) => grade[p.id].custo).find((c) => c.trim() !== "");

  function mudar<K extends keyof typeof dados>(campo: K, valor: (typeof dados)[K]) {
    setDados((atual) => ({ ...atual, [campo]: valor }));
    setSalvo(false);
  }

  function mudarGrade(id: number, campo: "cor" | "tamanho" | "custo", valor: string) {
    const texto = campo === "custo" ? valor : valor.toUpperCase();
    setGrade((atual) => ({ ...atual, [id]: { ...atual[id], [campo]: texto } }));
    setSalvo(false);
  }

  /** O mesmo custo do primeiro SKU preenchido em todos os SKUs. */
  function repetirCusto() {
    if (primeiroCusto === undefined) return;
    setGrade((atual) =>
      Object.fromEntries(Object.entries(atual).map(([id, item]) => [id, { ...item, custo: primeiroCusto }])),
    );
    setSalvo(false);
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    salvar.mutate(
      {
        ...dados,
        produtos: gradeAlterada.map((p) => ({
          id: p.id,
          cor: grade[p.id].cor,
          tamanho: grade[p.id].tamanho,
          custo: normalizarValor(grade[p.id].custo) || null,
        })),
      },
      { onSuccess: () => setSalvo(true) },
    );
  }

  function alternarMarcado(id: number) {
    setMarcados((atual) => {
      const novo = new Set(atual);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      return novo;
    });
  }

  function erroCampo(campo: string) {
    return erros[campo] ? <span className="erro-campo">{erros[campo]}</span> : null;
  }

  return (
    <div className="pagina-referencia">
      <div className="topo">
        <Link to="/cadastros/referencias" className="botao-link voltar">
          <ArrowLeft size={16} />
          Referências
        </Link>
        {usuario?.is_staff && (
          <Link
            className="botao botao-secundario botao-pequeno"
            to={`/admin/logs?${new URLSearchParams({
              entidade: "Referência",
              entidade_id: String(referencia.id),
              titulo: `${referencia.codigo} · ${referencia.descricao}`,
            })}`}
          >
            <History size={14} />
            Histórico
          </Link>
        )}
      </div>

      {referencia.conjunto && <AbasConjunto conjunto={referencia.conjunto} />}

      <form onSubmit={enviar} noValidate>
        <section className="cartao bloco">
          <h2>
            {referencia.codigo} <span>· {referencia.descricao}</span>
          </h2>
          <div className="cabecalho-referencia">
            <FotoReferencia referencia={referencia} podeEditar={podeEditar} />
            <div className="grade-campos">
              <div className="campo">
                <span className="rotulo">Código da referência</span>
                <span className="codigo-fixo" title="O código não muda depois de criado">
                  {referencia.codigo}
                </span>
              </div>
              <div className="campo">
                <label htmlFor="ref-descricao">Descrição</label>
                <input
                  id="ref-descricao"
                  maxLength={150}
                  value={dados.descricao}
                  disabled={!podeEditar}
                  onChange={(e) => mudar("descricao", e.target.value)}
                  aria-invalid={erros.descricao ? true : undefined}
                />
                {erroCampo("descricao")}
              </div>
              <CampoTabela
                id="ref-grupo"
                rotulo="Grupo"
                valor={dados.grupo}
                opcoes={opcoes?.grupos ?? []}
                desabilitado={!podeEditar}
                erro={erroCampo("grupo")}
                aoMudar={(v) => mudar("grupo", v)}
              />
              <CampoTabela
                id="ref-categoria"
                rotulo="Categoria"
                valor={dados.categoria}
                opcoes={opcoes?.categorias.map((c) => c.nome) ?? []}
                desabilitado={!podeEditar}
                erro={erroCampo("categoria")}
                aoMudar={(v) => {
                  mudar("categoria", v);
                  mudar("subcategoria", "");
                }}
              />
              <CampoTabela
                id="ref-subcategoria"
                rotulo="Subcategoria"
                valor={dados.subcategoria}
                opcoes={subcategorias}
                desabilitado={!podeEditar || !dados.categoria}
                erro={erroCampo("subcategoria")}
                aoMudar={(v) => mudar("subcategoria", v)}
              />
              <CampoTabela
                id="ref-tipo-corporacao"
                rotulo="Tipo de corporação"
                valor={dados.tipo_corporacao}
                opcoes={opcoes?.tipos_corporacao.map((t) => t.nome) ?? []}
                desabilitado={!podeEditar}
                erro={erroCampo("tipo_corporacao")}
                aoMudar={(v) => {
                  mudar("tipo_corporacao", v);
                  mudar("corporacao", "");
                }}
              />
              <CampoTabela
                id="ref-corporacao"
                rotulo="Corporação"
                valor={dados.corporacao}
                opcoes={corporacoes}
                desabilitado={!podeEditar || !dados.tipo_corporacao}
                erro={erroCampo("corporacao")}
                aoMudar={(v) => mudar("corporacao", v)}
              />
              <div className="campo">
                <label htmlFor="ref-genero">Gênero</label>
                <select
                  id="ref-genero"
                  value={dados.genero}
                  disabled={!podeEditar}
                  onChange={(e) => mudar("genero", e.target.value as Genero)}
                >
                  <option value="">—</option>
                  {opcoes?.generos.map((g) => (
                    <option key={g.valor} value={g.valor}>
                      {g.rotulo}
                    </option>
                  ))}
                </select>
              </div>
              <div className="campo situacao">
                <span className="rotulo">Situação</span>
                <Interruptor
                  ligado={dados.ativo}
                  rotulo={dados.ativo ? "Ativa" : "Inativa"}
                  descricao="Referência ativa"
                  desabilitado={!podeEditar}
                  aoAlternar={(ativo) => mudar("ativo", ativo)}
                />
              </div>
              <div className="campo situacao">
                <span className="rotulo">B2B</span>
                <Interruptor
                  ligado={dados.b2b}
                  rotulo={dados.b2b ? "Sim" : "Não"}
                  descricao="Referência vendida no B2B"
                  desabilitado={!podeEditar}
                  aoAlternar={(b2b) => mudar("b2b", b2b)}
                />
              </div>
              <div className="campo situacao">
                <span className="rotulo">B2C</span>
                <Interruptor
                  ligado={dados.b2c}
                  rotulo={dados.b2c ? "Sim" : "Não"}
                  descricao="Referência vendida no B2C"
                  desabilitado={!podeEditar}
                  aoAlternar={(b2c) => mudar("b2c", b2c)}
                />
              </div>
              <div className="campo situacao">
                <span className="rotulo">Personalização</span>
                <Interruptor
                  ligado={dados.personalizacao}
                  rotulo={dados.personalizacao ? "Sim" : "Não"}
                  descricao="Referência aceita personalização"
                  desabilitado={!podeEditar}
                  aoAlternar={(personalizacao) => mudar("personalizacao", personalizacao)}
                />
              </div>
              <div className="campo largo">
                <label htmlFor="ref-descricao-resumida">
                  Descrição resumida{" "}
                  <span className="opcional">(vai na etiqueta das partes, até 25 letras)</span>
                </label>
                <input
                  id="ref-descricao-resumida"
                  maxLength={25}
                  value={dados.descricao_resumida}
                  disabled={!podeEditar}
                  onChange={(e) => mudar("descricao_resumida", e.target.value.toUpperCase())}
                />
              </div>
              <div className="campo largo">
                <label htmlFor="ref-observacoes">
                  Observações <span className="opcional">(opcional)</span>
                </label>
                <textarea
                  id="ref-observacoes"
                  rows={2}
                  value={dados.observacoes}
                  disabled={!podeEditar}
                  onChange={(e) => mudar("observacoes", e.target.value)}
                />
              </div>
            </div>
          </div>
        </section>

        <section className="cartao bloco">
          <div className="titulo-bloco">
            <h2>
              SKUs <span>· {referencia.produtos.length}</span>
            </h2>
            {podeEditar && (
              <div className="acoes-bloco">
                <button
                  type="button"
                  className="botao botao-secundario botao-pequeno"
                  disabled={marcados.size === 0}
                  onClick={() => setConfirmarDesvincular(true)}
                >
                  <Unlink size={14} />
                  Desvincular{marcados.size > 0 ? ` (${marcados.size})` : ""}
                </button>
                <Link className="botao botao-secundario botao-pequeno" to="/cadastros/produtos">
                  <Plus size={14} />
                  Adicionar SKUs
                </Link>
              </div>
            )}
          </div>
          <p className="ajuda-bloco">
            Código, descrição, EAN, NCM, unidade, preço e situação (ativo/inativo) vêm do SAP e se atualizam
            sozinhos. Cor, tamanho e custo são do HUB.
          </p>

          <div className="tabela-rolagem">
            <table className="tabela">
              <thead>
                <tr>
                  {podeEditar && <th className="marcar" aria-label="Marcar" />}
                  <th>Código SAP</th>
                  <th>Descrição no SAP</th>
                  <th>EAN</th>
                  <th>NCM</th>
                  <th>Un.</th>
                  <th>Cor</th>
                  <th>Tamanho</th>
                  <th className="coluna-custo">
                    Custo
                    {podeEditar && referencia.produtos.length > 1 && (
                      <button
                        type="button"
                        className="repetir"
                        title="Usar o primeiro custo preenchido em todos os SKUs"
                        aria-label="Repetir o custo em todos os SKUs"
                        disabled={primeiroCusto === undefined}
                        onClick={repetirCusto}
                      >
                        <Copy size={12} />
                      </button>
                    )}
                  </th>
                  <th className="valor">Preço</th>
                </tr>
              </thead>
              <tbody>
                {referencia.produtos.length === 0 && (
                  <tr>
                    <td className="vazio" colSpan={10}>
                      Nenhum SKU nesta referência.
                    </td>
                  </tr>
                )}
                {referencia.produtos.map((p) => (
                  <tr key={p.id} className={p.ativo ? "" : "inativo"}>
                    {podeEditar && (
                      <td className="marcar">
                        <input
                          type="checkbox"
                          aria-label={`Marcar ${p.codigo}`}
                          checked={marcados.has(p.id)}
                          onChange={() => alternarMarcado(p.id)}
                        />
                      </td>
                    )}
                    <td>
                      <code>{p.codigo}</code>
                    </td>
                    <td>
                      {p.descricao}
                      {!p.ativo && <span className="etiqueta neutra">Inativo no SAP</span>}
                    </td>
                    <td className="ean">{p.ean || "—"}</td>
                    <td className="ean">{p.ncm || "—"}</td>
                    <td>{p.unidade || "—"}</td>
                    <td className="celula-grade">
                      <input
                        aria-label={`Cor de ${p.codigo}`}
                        list="opcoes-cores"
                        maxLength={40}
                        value={grade[p.id].cor}
                        disabled={!podeEditar}
                        placeholder="Cor"
                        onChange={(e) => mudarGrade(p.id, "cor", e.target.value)}
                      />
                    </td>
                    <td className="celula-grade tamanho">
                      <input
                        aria-label={`Tamanho de ${p.codigo}`}
                        list="opcoes-tamanhos"
                        maxLength={10}
                        value={grade[p.id].tamanho}
                        disabled={!podeEditar}
                        placeholder="Tam."
                        onChange={(e) => mudarGrade(p.id, "tamanho", e.target.value)}
                      />
                    </td>
                    <td className="celula-grade custo">
                      <input
                        aria-label={`Custo de ${p.codigo}`}
                        inputMode="decimal"
                        value={grade[p.id].custo}
                        disabled={!podeEditar}
                        placeholder="0,00"
                        onChange={(e) => mudarGrade(p.id, "custo", e.target.value.replace(/[^\d,.]/g, ""))}
                      />
                    </td>
                    <td className="valor">{reais(p.preco)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <datalist id="opcoes-cores">
            {opcoes?.cores.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <datalist id="opcoes-tamanhos">
            {opcoes?.tamanhos.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </section>

        <PreviaGrade referencia={referencia} grade={grade} />

        {podeEditar && (
          <div className="barra-salvar cartao">
            {erroGeral && (
              <span className="erro-campo" role="alert">
                {erroGeral}
              </span>
            )}
            {!erroGeral && (
              <span className="estado">
                {alterado ? "Alterações não salvas" : salvo ? "Salvo." : "Nada alterado"}
              </span>
            )}
            <button type="submit" className="botao botao-primario" disabled={!alterado || salvar.isPending}>
              {salvar.isPending ? "Salvando…" : "Salvar"}
            </button>
          </div>
        )}
      </form>

      {referencia.conjunto?.composicao && (
        <ComposicaoConjunto referencia={referencia} podeEditar={podeEditar} />
      )}

      <Confirmacao
        aberta={confirmarDesvincular}
        titulo="Desvincular SKUs"
        textoConfirmar="Desvincular"
        tipo="perigo"
        processando={desvincular.isPending}
        erro={desvincular.error ? mensagemDeErro(desvincular.error) : null}
        aoCancelar={() => setConfirmarDesvincular(false)}
        aoConfirmar={() =>
          desvincular.mutate([...marcados], {
            onSuccess: () => {
              setConfirmarDesvincular(false);
              setMarcados(new Set());
            },
          })
        }
      >
        <p>
          {marcados.size === 1 ? "O SKU volta" : `Os ${marcados.size} SKUs voltam`} para a lista de Produtos
          do SAP e {marcados.size === 1 ? "perde" : "perdem"} a cor e o tamanho.
          {alterado && " As alterações não salvas desta tela serão descartadas."}
        </p>
      </Confirmacao>
    </div>
  );
}

/** Foto da referência: a mesma para a grade inteira. Envia na hora (não espera o "Salvar"). */
function FotoReferencia({ referencia, podeEditar }: { referencia: Referencia; podeEditar: boolean }) {
  const enviar = useEnviarFoto(referencia.id);
  const remover = useRemoverFoto(referencia.id);
  const seletor = useRef<HTMLInputElement>(null);
  const ocupado = enviar.isPending || remover.isPending;
  const erro = enviar.error ?? remover.error;

  return (
    <div className="foto-referencia">
      <div className={`moldura${referencia.foto_url ? "" : " vazia"}`}>
        {referencia.foto_url ? (
          <img src={referencia.foto_url} alt={`Foto da referência ${referencia.codigo}`} />
        ) : (
          <span>Sem foto</span>
        )}
        {ocupado && <span className="enviando">{enviar.isPending ? "Enviando…" : "Removendo…"}</span>}
      </div>
      {podeEditar && (
        <div className="acoes-foto">
          <input
            ref={seletor}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={(e) => {
              const arquivo = e.target.files?.[0];
              if (arquivo) enviar.mutate(arquivo);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            className="botao botao-secundario botao-pequeno"
            disabled={ocupado}
            onClick={() => seletor.current?.click()}
          >
            <ImagePlus size={14} />
            {referencia.foto_url ? "Trocar foto" : "Colocar foto"}
          </button>
          {referencia.foto_url && (
            <button
              type="button"
              className="botao-link perigo"
              disabled={ocupado}
              onClick={() => remover.mutate()}
              aria-label="Remover foto"
              title="Remover foto"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      )}
      {erro && <span className="erro-campo">{errosDosCampos(erro).arquivo ?? mensagemDeErro(erro)}</span>}
    </div>
  );
}

/** Cores × tamanhos com o SKU de cada célula, como a grade está no formulário (antes de salvar). */
function PreviaGrade({ referencia, grade }: { referencia: Referencia; grade: Grade }) {
  const linhas = referencia.produtos.map((p) => ({
    codigo: p.codigo,
    ativo: p.ativo,
    cor: normalizar(grade[p.id].cor),
    tamanho: normalizar(grade[p.id].tamanho),
  }));
  const cores = [...new Set(linhas.map((l) => l.cor).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const tamanhos = [...new Set(linhas.map((l) => l.tamanho).filter(Boolean))].sort(compararTamanhos);
  const incompletos = linhas.filter((l) => !l.cor || !l.tamanho).length;

  if (cores.length === 0 || tamanhos.length === 0) {
    return (
      <section className="cartao bloco">
        <h2>Grade</h2>
        <p className="ajuda-bloco">Preencha a cor e o tamanho dos SKUs para ver a grade.</p>
      </section>
    );
  }

  return (
    <section className="cartao bloco">
      <div className="titulo-bloco">
        <h2>
          Grade{" "}
          <span>
            · {cores.length} {cores.length === 1 ? "cor" : "cores"} × {tamanhos.length}{" "}
            {tamanhos.length === 1 ? "tamanho" : "tamanhos"}
          </span>
        </h2>
        {incompletos > 0 && (
          <span className="etiqueta destaque">
            {incompletos} {incompletos === 1 ? "SKU" : "SKUs"} sem cor ou tamanho
          </span>
        )}
      </div>
      <div className="tabela-rolagem">
        <table className="tabela previa-grade">
          <thead>
            <tr>
              <th>Cor</th>
              {tamanhos.map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cores.map((cor) => (
              <tr key={cor}>
                <th scope="row">{cor}</th>
                {tamanhos.map((tamanho) => {
                  const skus = linhas.filter((l) => l.cor === cor && l.tamanho === tamanho);
                  return (
                    <td
                      key={tamanho}
                      className={skus.length > 1 ? "repetido" : skus.length === 0 ? "vazia" : ""}
                      title={skus.length > 1 ? "Dois SKUs na mesma cor e tamanho" : undefined}
                    >
                      {skus.length === 0
                        ? "—"
                        : skus.map((s, i) => (
                            <span
                              key={s.codigo}
                              className={s.ativo ? "" : "sku-inativo"}
                              title={s.ativo ? undefined : "Inativo no SAP"}
                            >
                              {i > 0 && ", "}
                              {s.codigo}
                            </span>
                          ))}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Conjunto: uma aba para a referência do conjunto e uma para cada subproduto (cada aba é a sua referência). */
function AbasConjunto({ conjunto }: { conjunto: Conjunto }) {
  const abas = [
    { ...conjunto.mae, rotulo: `Conjunto ${conjunto.mae.codigo}` },
    ...conjunto.subprodutos.map((s) => ({
      ...s,
      rotulo: `${s.letra} – ${s.posicao_rotulo} · ${s.codigo}`,
    })),
  ];
  return (
    <nav className="abas-conjunto" aria-label="Referências do conjunto">
      {abas.map((aba) => (
        <NavLink key={aba.id} to={`/cadastros/referencias/${aba.id}`} title={aba.descricao} end>
          {aba.rotulo}
        </NavLink>
      ))}
      {conjunto.subprodutos.length < 2 && (
        <Link
          className="aba-falta"
          to="/cadastros/produtos"
          title="Selecione os SKUs e use 'Subproduto de um conjunto'"
        >
          + {conjunto.subprodutos.some((s) => s.posicao === "cima") ? "parte de baixo" : "parte de cima"}
        </Link>
      )}
    </nav>
  );
}

const rotuloSku = (s: SkuConjunto | null) =>
  s ? `${s.codigo} · ${[s.cor, s.tamanho].filter(Boolean).join(" ") || "sem cor/tamanho"}` : "";

/**
 * De que é feito cada SKU do conjunto: o SKU de cima e o de baixo. Montado sozinho pelo tamanho ("G/44": G em
 * cima, 44 embaixo, mesma cor); dá para trocar na mão quando a regra não acerta.
 */
function ComposicaoConjunto({ referencia, podeEditar }: { referencia: Referencia; podeEditar: boolean }) {
  const composicao = referencia.conjunto?.composicao;
  const salvar = useComposicao(referencia.id);
  if (!composicao) return null;
  const pendentes = composicao.linhas.filter((l) => !l.cima || !l.baixo).length;

  function escolher(
    produto: number,
    atual: { cima: SkuConjunto | null; baixo: SkuConjunto | null },
    campo: "cima" | "baixo",
    valor: string,
  ) {
    const novo = {
      cima: atual.cima?.id ?? null,
      baixo: atual.baixo?.id ?? null,
      [campo]: valor ? Number(valor) : null,
    };
    salvar.mutate({ produto, ...novo });
  }

  return (
    <section className="cartao bloco composicao-conjunto">
      <div className="titulo-bloco">
        <h2>
          Composição do conjunto <span>· {composicao.linhas.length} SKUs</span>
        </h2>
        {pendentes > 0 && (
          <span className="etiqueta destaque">
            {pendentes} {pendentes === 1 ? "SKU sem par" : "SKUs sem par"}
          </span>
        )}
      </div>
      <p className="ajuda-bloco">
        Cada SKU do conjunto é feito de 1 peça de cima e 1 de baixo. O HUB liga sozinho pelo tamanho ("G/44" =
        G em cima e 44 embaixo, mesma cor). Se não acertar, escolha na mão; "Automático" volta para a regra.
      </p>
      {salvar.error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(salvar.error)}
        </div>
      )}
      <div className="tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>SKU do conjunto</th>
              <th>Parte de cima</th>
              <th>Parte de baixo</th>
              <th aria-label="Situação" />
            </tr>
          </thead>
          <tbody>
            {composicao.linhas.map((l) => (
              <tr key={l.conjunto.id}>
                <td>{rotuloSku(l.conjunto)}</td>
                {(["cima", "baixo"] as const).map((campo) => (
                  <td key={campo} className={l[campo] ? "" : "sem-par"}>
                    {podeEditar ? (
                      <select
                        aria-label={`${campo === "cima" ? "Parte de cima" : "Parte de baixo"} de ${l.conjunto.codigo}`}
                        value={l[campo]?.id ?? ""}
                        disabled={salvar.isPending}
                        onChange={(e) => escolher(l.conjunto.id, l, campo, e.target.value)}
                      >
                        <option value="">— sem par —</option>
                        {(campo === "cima" ? composicao.opcoes_cima : composicao.opcoes_baixo).map((o) => (
                          <option key={o.id} value={o.id}>
                            {rotuloSku(o)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      rotuloSku(l[campo]) || "— sem par —"
                    )}
                  </td>
                ))}
                <td>
                  {l.manual ? (
                    <span className="manual">
                      Na mão{" "}
                      {podeEditar && (
                        <button
                          type="button"
                          className="botao-link"
                          disabled={salvar.isPending}
                          onClick={() => salvar.mutate({ produto: l.conjunto.id, cima: null, baixo: null })}
                        >
                          Automático
                        </button>
                      )}
                    </span>
                  ) : (
                    <span className="automatico">Automático</span>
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
