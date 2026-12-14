import { errosDosCampos, mensagemDeErro } from "@/shared";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { usePermissao } from "@/auth/use_permissao";
import { Confirmacao } from "@/components/confirmacao/confirmacao";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import {
  DIAS,
  duracao,
  useCopiarDia,
  useExcluirFaixa,
  useHorarios,
  useSalvarFaixa,
  type DadosFaixa,
  type FaixaHorario,
} from "./horarios_api";

import "./horarios.css";

/** Dia da semana de hoje no padrão do backend (segunda = 0). */
const hoje = () => (new Date().getDay() + 6) % 7;

/**
 * Cadastros → Horários de produção: a jornada de cada dia da semana em faixas produtivas e pausas
 * (café, almoço). Só as faixas produtivas pedem o apontamento hora a hora e contam meta.
 */
export function Horarios() {
  const pode = usePermissao("cadastros");
  const { data: faixas, isPending, error } = useHorarios();
  const excluir = useExcluirFaixa();
  const [dia, setDia] = useState(hoje);
  // undefined = janela fechada; null = nova faixa; FaixaHorario = editando.
  const [editando, setEditando] = useState<FaixaHorario | null | undefined>(undefined);
  const [excluindo, setExcluindo] = useState<FaixaHorario | null>(null);
  const [copiando, setCopiando] = useState(false);

  // Na mesma hora de início, a produtiva vem antes da pausa que fica dentro dela.
  const doDia = (d: number) =>
    (faixas ?? [])
      .filter((f) => f.dia === d)
      .sort((a, b) => a.inicio.localeCompare(b.inicio) || (a.tipo === "produtiva" ? -1 : 1));
  const produtivo = (d: number) =>
    doDia(d)
      .filter((f) => f.tipo === "produtiva")
      .reduce((soma, f) => soma + f.minutos_uteis, 0);
  const porId = new Map(faixas?.map((f) => [f.id, f]));
  const lista = doDia(dia);
  const pausas = lista.filter((f) => f.tipo === "pausa").reduce((soma, f) => soma + f.minutos, 0);

  return (
    <div className="pagina-horarios">
      <div className="topo">
        <p>
          A jornada de cada dia em faixas. As <b>produtivas</b> pedem o apontamento hora a hora no tablet da
          célula e contam meta; as <b>pausas</b> (café, almoço) não. Uma pausa pode ficar dentro de uma faixa
          produtiva (ex.: faixa 08:00–09:10 com café de 10 min): a faixa continua sendo um apontamento só e a
          meta usa os minutos úteis. Dia sem faixas não produz.
        </p>
      </div>

      <nav className="dias" aria-label="Dia da semana">
        {DIAS.map((nome, d) => (
          <button
            key={nome}
            type="button"
            className={d === dia ? "ativo" : ""}
            aria-pressed={d === dia}
            onClick={() => setDia(d)}
          >
            <strong>{nome}</strong>
            <small>{produtivo(d) ? `${duracao(produtivo(d))} produtivas` : "não produz"}</small>
          </button>
        ))}
      </nav>

      {(error || excluir.error) && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error ?? excluir.error, "Não foi possível carregar os horários.")}
        </div>
      )}

      <section className="cartao dia">
        <div className="titulo-dia">
          <h2>
            {DIAS[dia]}
            <span>
              {duracao(produtivo(dia))} produtivas{pausas ? ` · ${duracao(pausas)} de pausas` : ""}
            </span>
          </h2>
          {pode("editar") && (
            <div className="acoes-dia">
              <button
                className="botao botao-secundario botao-pequeno"
                disabled={lista.length === 0}
                onClick={() => setCopiando(true)}
              >
                <Copy size={14} />
                Copiar para outros dias
              </button>
              <button className="botao botao-primario botao-pequeno" onClick={() => setEditando(null)}>
                <Plus size={14} />
                Nova faixa
              </button>
            </div>
          )}
        </div>

        <div className="tabela-rolagem">
          <table className="tabela">
            <thead>
              <tr>
                <th>Início</th>
                <th>Fim</th>
                <th className="numero">Duração</th>
                <th>Tipo</th>
                <th>Descrição</th>
                <th className="acoes" aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              {isPending && (
                <tr>
                  <td className="vazio" colSpan={6}>
                    Carregando…
                  </td>
                </tr>
              )}
              {!isPending && lista.length === 0 && (
                <tr>
                  <td className="vazio" colSpan={6}>
                    Nenhuma faixa em {DIAS[dia].toLowerCase()}: neste dia não há produção.
                  </td>
                </tr>
              )}
              {lista.map((f) => (
                <tr key={f.id} className={`${f.tipo}${f.dentro_de ? " dentro" : ""}`}>
                  <td className="hora">{f.inicio}</td>
                  <td className="hora">{f.fim}</td>
                  <td className="numero">
                    {duracao(f.minutos_uteis)}
                    {f.minutos_uteis !== f.minutos && (
                      <small className="total-faixa">de {duracao(f.minutos)}</small>
                    )}
                  </td>
                  <td>
                    <span className={`etiqueta ${f.tipo === "produtiva" ? "sucesso" : "neutra"}`}>
                      {f.tipo_rotulo}
                    </span>
                  </td>
                  <td>
                    {f.descricao || "—"}
                    {f.dentro_de && porId.get(f.dentro_de) && (
                      <small className="dentro-de">
                        dentro da faixa {porId.get(f.dentro_de)?.inicio}–{porId.get(f.dentro_de)?.fim}
                      </small>
                    )}
                  </td>
                  <td className="acoes">
                    {pode("editar") && (
                      <>
                        <button className="botao-link" onClick={() => setEditando(f)} aria-label="Editar">
                          <Pencil size={14} />
                        </button>
                        <button
                          className="botao-link perigo"
                          onClick={() => setExcluindo(f)}
                          aria-label="Excluir"
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {editando !== undefined && (
        <FormularioFaixa
          key={editando?.id ?? "nova"}
          faixa={editando ?? undefined}
          dia={dia}
          sugestaoInicio={lista.reduce((maior, f) => (f.fim > maior ? f.fim : maior), "") || "07:00"}
          aoFechar={() => setEditando(undefined)}
        />
      )}

      {copiando && (
        <JanelaCopiar de={dia} temFaixas={(d) => doDia(d).length > 0} aoFechar={() => setCopiando(false)} />
      )}

      <Confirmacao
        aberta={excluindo !== null}
        titulo="Excluir faixa?"
        textoConfirmar="Excluir"
        tipo="perigo"
        processando={excluir.isPending}
        erro={excluir.error ? mensagemDeErro(excluir.error) : null}
        aoConfirmar={() => excluindo && excluir.mutate(excluindo.id, { onSuccess: () => setExcluindo(null) })}
        aoCancelar={() => {
          excluir.reset();
          setExcluindo(null);
        }}
      >
        {excluindo && (
          <p>
            {DIAS[excluindo.dia]}, {excluindo.inicio}–{excluindo.fim} ({excluindo.tipo_rotulo.toLowerCase()}).
          </p>
        )}
      </Confirmacao>
    </div>
  );
}

function FormularioFaixa({
  faixa,
  dia,
  sugestaoInicio,
  aoFechar,
}: {
  faixa?: FaixaHorario;
  dia: number;
  sugestaoInicio: string;
  aoFechar: () => void;
}) {
  const [dados, setDados] = useState<DadosFaixa>(() =>
    faixa
      ? { dia: faixa.dia, inicio: faixa.inicio, fim: faixa.fim, tipo: faixa.tipo, descricao: faixa.descricao }
      : { dia, inicio: sugestaoInicio, fim: "", tipo: "produtiva", descricao: "" },
  );
  const salvar = useSalvarFaixa(faixa?.id);
  const erros = errosDosCampos(salvar.error);
  const erroGeral = salvar.error && Object.keys(erros).length === 0 ? mensagemDeErro(salvar.error) : null;

  function mudar<C extends keyof DadosFaixa>(campo: C, valor: DadosFaixa[C]) {
    setDados((atual) => ({ ...atual, [campo]: valor }));
  }

  return (
    <JanelaFormulario
      aberta
      titulo={
        faixa ? `Editar faixa de ${DIAS[dia].toLowerCase()}` : `Nova faixa de ${DIAS[dia].toLowerCase()}`
      }
      textoSalvar={faixa ? "Salvar" : "Criar faixa"}
      processando={salvar.isPending}
      erro={erroGeral}
      aoSalvar={() => salvar.mutate(dados, { onSuccess: aoFechar })}
      aoFechar={aoFechar}
    >
      <div className="campos-horario">
        <div className="campo">
          <label htmlFor="faixa-inicio">Início</label>
          <input
            id="faixa-inicio"
            type="time"
            value={dados.inicio}
            onChange={(e) => mudar("inicio", e.target.value)}
            aria-invalid={erros.inicio ? true : undefined}
          />
        </div>
        <div className="campo">
          <label htmlFor="faixa-fim">Fim</label>
          <input
            id="faixa-fim"
            type="time"
            value={dados.fim}
            onChange={(e) => mudar("fim", e.target.value)}
            aria-invalid={erros.fim ? true : undefined}
          />
        </div>
      </div>
      {(erros.inicio || erros.fim) && <span className="erro-campo">{erros.inicio ?? erros.fim}</span>}
      <div className="campo">
        <label htmlFor="faixa-tipo">Tipo</label>
        <select
          id="faixa-tipo"
          value={dados.tipo}
          onChange={(e) => mudar("tipo", e.target.value as DadosFaixa["tipo"])}
        >
          <option value="produtiva">Produtiva (pede apontamento e conta meta)</option>
          <option value="pausa">Pausa (café, almoço…)</option>
        </select>
      </div>
      <div className="campo">
        <label htmlFor="faixa-descricao">
          Descrição <span className="opcional">(opcional)</span>
        </label>
        <input
          id="faixa-descricao"
          maxLength={60}
          value={dados.descricao}
          placeholder={dados.tipo === "pausa" ? "Ex.: Café, Almoço" : "Ex.: 1ª hora"}
          onChange={(e) => mudar("descricao", e.target.value)}
        />
      </div>
    </JanelaFormulario>
  );
}

function JanelaCopiar({
  de,
  temFaixas,
  aoFechar,
}: {
  de: number;
  temFaixas: (dia: number) => boolean;
  aoFechar: () => void;
}) {
  const copiar = useCopiarDia();
  const [para, setPara] = useState<Set<number>>(new Set());
  const substitui = [...para].filter(temFaixas);

  function alternar(dia: number) {
    setPara((atual) => {
      const novo = new Set(atual);
      if (novo.has(dia)) novo.delete(dia);
      else novo.add(dia);
      return novo;
    });
  }

  return (
    <JanelaFormulario
      aberta
      titulo={`Copiar ${DIAS[de].toLowerCase()} para…`}
      textoSalvar="Copiar"
      processando={copiar.isPending}
      erro={copiar.error ? mensagemDeErro(copiar.error) : para.size === 0 ? "Escolha os dias." : null}
      aoSalvar={() => para.size && copiar.mutate({ de, para: [...para] }, { onSuccess: aoFechar })}
      aoFechar={aoFechar}
    >
      <div className="dias-copiar">
        {DIAS.map((nome, d) =>
          d === de ? null : (
            <label key={nome}>
              <input type="checkbox" checked={para.has(d)} onChange={() => alternar(d)} />
              {nome}
            </label>
          ),
        )}
      </div>
      {substitui.length > 0 && (
        <p className="aviso-copiar">
          As faixas de {substitui.map((d) => DIAS[d].toLowerCase()).join(", ")} serão trocadas pelas de{" "}
          {DIAS[de].toLowerCase()}.
        </p>
      )}
    </JanelaFormulario>
  );
}
