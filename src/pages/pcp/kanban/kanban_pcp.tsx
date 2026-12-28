import { mensagemDeErro } from "@/shared";
import { GripVertical, Scissors, Send, X } from "lucide-react";
import { useEffect, useState, type DragEvent } from "react";

import { usePermissao } from "@/auth/use_permissao";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import { LinhaFaccao } from "../../tv/kanban/kanban";
import { useKanban, type CardKanban, type ColunaKanban } from "../../tv/kanban/kanban_api";
import {
  useFecharCorte,
  useFecharEnvio,
  useMover,
  useOpcoesEnvio,
  usePriorizar,
  type Mover,
} from "./kanban_pcp_api";

import "./kanban_pcp.css";

/** O que está sendo arrastado: um card (OC, OP, pacote) ou um pacote dentro do card da OP no Estoque 1. */
interface Arrasto {
  tipo: Mover["tipo"];
  /** OC, OP ou pacote (no card de pacote, o id do pacote). */
  id: number;
  coluna: string;
  card: CardKanban;
  /** OC e OP: dá para mudar a ordem na coluna (prioridade). */
  reordena: boolean;
}

/** Para onde cada card pode ir (o backend confere as mesmas regras da bipagem). */
function destinos(a: Arrasto): string[] {
  if (a.tipo === "oc" && a.coluna === "ocs") return ["corte"];
  if (a.coluna === "estoque-1" && a.tipo !== "oc") return ["preparacao"];
  if (a.tipo === "pacote" && a.coluna === "preparacao") return ["estoque-2"];
  if (a.tipo === "pacote" && a.coluna === "estoque-2")
    return [a.card.destino === "outsourcing" ? "outsourcing" : "producao"];
  if (a.tipo === "op" && a.coluna === "producao" && !a.card.embalando && a.card.destino !== "outsourcing")
    return ["embalagem"];
  return [];
}

const ROTULO_ESTADO: Record<CardKanban["estado"], string> = {
  aguardando: "Aguardando corte",
  cortando: "Cortando",
  bipando: "Bipando partes",
  na_etapa: "Na etapa",
  preparando: "Preparando",
  preparado: "Preparado",
  embalando: "Embalando",
  aguardando_entrada: "Aguardando entrada",
  devolvida: "Devolvida: não conferiu",
  montando: "Montando envio",
  na_faccao: "Na facção",
  retornando: "Voltando",
};

function duracao(minutos: number) {
  if (minutos < 60) return `${Math.max(0, Math.floor(minutos))} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `${horas}h${String(Math.floor(minutos % 60)).padStart(2, "0")}`;
  return `${Math.floor(horas / 24)}d ${horas % 24}h`;
}

function useAgora() {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setAgora(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return agora;
}

/**
 * PCP → Kanban: o mesmo quadro da TV, mas o PCP arrasta os cards para a próxima etapa (faz o mesmo que a
 * bipagem do setor, fica na auditoria) e muda a ordem das OCs e OPs na coluna (prioridade, a TV segue).
 */
export function KanbanPcp() {
  const pode = usePermissao("pcp");
  const editar = pode("editar");
  const { data, error } = useKanban();
  const agora = useAgora();
  const mover = useMover();
  const priorizar = usePriorizar();
  const [arrasto, setArrasto] = useState<Arrasto | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState<Arrasto | null>(null);
  const [fecharCorte, setFecharCorte] = useState<CardKanban | null>(null);
  const [fecharEnvio, setFecharEnvio] = useState<{ id: number; codigo: string; faccionista: string } | null>(
    null,
  );

  const permitidos = arrasto ? destinos(arrasto) : [];
  const falhou = (e: unknown) => setErro(mensagemDeErro(e, "Não foi possível mover o card."));

  function soltarNaColuna(coluna: ColunaKanban, antesDe?: CardKanban) {
    const a = arrasto;
    setArrasto(null);
    if (!a) return;
    setErro(null);
    if (a.coluna === coluna.setor.codigo) {
      if (a.reordena) reordenar(a, coluna, antesDe);
      return;
    }
    if (!destinos(a).includes(coluna.setor.codigo)) return;
    if (coluna.setor.codigo === "outsourcing") {
      setEnviando(a);
      return;
    }
    mover.mutate({ tipo: a.tipo, id: a.id, para: coluna.setor.codigo }, { onError: falhou });
  }

  function reordenar(a: Arrasto, coluna: ColunaKanban, antesDe?: CardKanban) {
    const tipo = a.tipo as "oc" | "op";
    const ids = coluna.cards.filter((c) => c.tipo === tipo).map((c) => c.id);
    const sem = ids.filter((id) => id !== a.id);
    const posicao = antesDe && antesDe.tipo === tipo ? sem.indexOf(antesDe.id) : -1;
    const nova = posicao < 0 ? [...sem, a.id] : [...sem.slice(0, posicao), a.id, ...sem.slice(posicao)];
    if (nova.join() === ids.join()) return;
    priorizar.mutate(
      { tipo, ids: nova, coluna: coluna.setor.codigo },
      { onError: (e) => setErro(mensagemDeErro(e, "Não foi possível mudar a ordem.")) },
    );
  }

  return (
    <div className="pagina-kanban-pcp">
      <p className="ajuda">
        {editar
          ? "Arraste o card para a próxima etapa (faz o mesmo que a bipagem do setor e fica na auditoria). " +
            "Arraste OCs e OPs para cima ou para baixo para mudar a prioridade; a TV segue a mesma ordem."
          : "Você só pode ver o kanban. Para mover os cards é preciso a permissão de editar no PCP."}
      </p>

      {(erro || error) && (
        <div className="alerta-erro" role="alert">
          <span>{erro ?? mensagemDeErro(error, "Não foi possível carregar o kanban.")}</span>
          {erro && (
            <button
              type="button"
              className="botao-link"
              aria-label="Fechar aviso"
              onClick={() => setErro(null)}
            >
              <X size={16} />
            </button>
          )}
        </div>
      )}

      {data && (
        <div className={`quadro${mover.isPending ? " atualizando" : ""}`}>
          {data.colunas.map((coluna) => {
            const codigo = coluna.setor.codigo;
            const destino = permitidos.includes(codigo);
            const mesma = arrasto?.coluna === codigo && arrasto.reordena;
            return (
              <section
                key={codigo}
                className={`coluna ${coluna.setor.tipo}${destino ? " destino" : ""}${arrasto && !destino && !mesma ? " apagada" : ""}`}
                onDragOver={(e) => {
                  if (destino || mesma) e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  soltarNaColuna(coluna);
                }}
              >
                <h2>
                  {coluna.setor.nome}
                  <span className="contagem">{coluna.cards.length}</span>
                </h2>
                {coluna.resumo.fechadas_hoje !== undefined && (
                  <p className="resumo">Fechadas hoje: {coluna.resumo.fechadas_hoje}</p>
                )}
                <div className="cards">
                  {coluna.cards.map((card) => (
                    <Card
                      key={`${card.tipo}-${card.id}`}
                      card={card}
                      coluna={codigo}
                      agora={agora}
                      editar={editar}
                      arrasto={arrasto}
                      aoArrastar={setArrasto}
                      aoSoltarAntes={() => soltarNaColuna(coluna, card)}
                      aoFecharCorte={() => setFecharCorte(card)}
                      aoFecharEnvio={setFecharEnvio}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {enviando && <JanelaEnvio arrasto={enviando} aoFechar={() => setEnviando(null)} />}
      {fecharCorte && <JanelaFecharCorte card={fecharCorte} aoFechar={() => setFecharCorte(null)} />}
      {fecharEnvio && <JanelaFecharEnvio envio={fecharEnvio} aoFechar={() => setFecharEnvio(null)} />}
    </div>
  );
}

function Card({
  card,
  coluna,
  agora,
  editar,
  arrasto,
  aoArrastar,
  aoSoltarAntes,
  aoFecharCorte,
  aoFecharEnvio,
}: {
  card: CardKanban;
  coluna: string;
  agora: number;
  editar: boolean;
  arrasto: Arrasto | null;
  aoArrastar: (a: Arrasto | null) => void;
  aoSoltarAntes: () => void;
  aoFecharCorte: () => void;
  aoFecharEnvio: (envio: { id: number; codigo: string; faccionista: string }) => void;
}) {
  const minutos = (agora - new Date(card.desde).getTime()) / 60_000;
  const variosSkus = new Set(card.pacotes.map((p) => p.sku)).size > 1;
  const tipo = card.tipo === "caixa" || card.tipo === "envio" ? null : card.tipo;
  const id = card.tipo === "pacote" ? card.pacote?.id : card.id;
  const meu: Arrasto | null =
    tipo && id ? { tipo, id, coluna, card, reordena: tipo === "oc" || tipo === "op" } : null;
  // Pode arrastar: tem para onde ir ou dá para mudar a ordem.
  const arrastavel = editar && meu !== null && (meu.reordena || destinos(meu).length > 0);
  // Soltar em cima de outra OC/OP da mesma coluna = passar na frente dela.
  const alvo =
    arrasto?.reordena && arrasto.coluna === coluna && arrasto.tipo === card.tipo && arrasto.id !== card.id;
  const [sobre, setSobre] = useState(false);
  const arrastando = arrasto?.card === card && arrasto.tipo === card.tipo;

  function comecar(e: DragEvent, a: Arrasto) {
    e.stopPropagation();
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", `${a.tipo}:${a.id}`);
    aoArrastar(a);
  }

  return (
    <article
      className={`card ${card.estado}${arrastavel ? " arrastavel" : ""}${sobre ? " soltar-antes" : ""}${arrastando ? " arrastando" : ""}`}
      draggable={arrastavel}
      onDragStart={(e) => meu && comecar(e, meu)}
      onDragEnd={() => aoArrastar(null)}
      onDragOver={(e) => {
        if (!alvo) return;
        e.preventDefault();
        e.stopPropagation();
        setSobre(true);
      }}
      onDragLeave={() => setSobre(false)}
      onDrop={(e) => {
        if (!alvo) {
          // Soltou no próprio lugar: não muda a ordem (sem isso a coluna levaria o card para o fim).
          if (arrastando && arrasto?.coluna === coluna) {
            e.preventDefault();
            e.stopPropagation();
            aoArrastar(null);
          }
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        setSobre(false);
        aoSoltarAntes();
      }}
    >
      <div className="topo">
        <strong>
          {arrastavel && <GripVertical size={14} className="alca" />}
          {card.codigo}
          {card.pacote && (
            <span className="numero-pacote">
              {" "}
              · Pacote {card.pacote.numero}
              {card.pacote.total ? `/${card.pacote.total}` : ""}
            </span>
          )}
        </strong>
        <span className="tempo">{duracao(minutos)}</span>
      </div>
      <p className="produto">
        <b>{card.referencia}</b> {card.descricao}
      </p>
      {card.conjunto && <p className="conjunto">{card.conjunto}</p>}
      {card.tipo === "envio" && <LinhaFaccao card={card} />}
      <div className="rodape">
        <span className="estado">
          {ROTULO_ESTADO[card.estado]}
          {card.pacote && ` · ${card.pacote.sku}`}
          {card.destino === "outsourcing" &&
            card.tipo !== "caixa" &&
            card.tipo !== "envio" &&
            " · Outsourcing"}
        </span>
        <span className="pecas">
          {card.estado === "embalando" || card.estado === "retornando"
            ? `${card.embaladas ?? 0}/${card.pecas}`
            : card.pecas}{" "}
          pç
        </span>
      </div>
      {card.estado === "bipando" && (
        <p className="progresso-texto">
          Etiquetas: {card.bipadas ?? 0}/{card.etiquetas ?? 0}
        </p>
      )}

      {card.pacotes.length > 0 && (
        <ul className="pacotes">
          {card.pacotes.map((p) => {
            // No Estoque 1, o pacote que ainda não saiu vai sozinho para a Preparação.
            const solto = editar && coluna === "estoque-1" && !p.marcado;
            return (
              <li
                key={p.id}
                className={`${p.marcado ? "marcado" : ""}${solto ? " arrastavel" : ""}`}
                draggable={solto}
                onDragStart={(e) => comecar(e, { tipo: "pacote", id: p.id, coluna, card, reordena: false })}
                onDragEnd={() => aoArrastar(null)}
              >
                {variosSkus && <b>{p.sku} · </b>}
                Pacote {p.numero} - {p.quantidade} pç
              </li>
            );
          })}
        </ul>
      )}

      {editar && card.tipo === "oc" && coluna === "corte" && (
        <div className="acoes-card">
          {card.conferida ? (
            <button type="button" className="botao botao-secundario" onClick={aoFecharCorte}>
              <Scissors size={14} />
              Fechar corte
            </button>
          ) : (
            <small>Fechar corte: depois da conferência.</small>
          )}
        </div>
      )}
      {editar && card.tipo === "envio" && card.estado === "montando" && card.faccionista && (
        <div className="acoes-card">
          <button
            type="button"
            className="botao botao-secundario"
            onClick={() =>
              aoFecharEnvio({ id: card.id, codigo: card.codigo, faccionista: card.faccionista ?? "" })
            }
          >
            <Send size={14} />
            Fechar envio
          </button>
        </div>
      )}
    </article>
  );
}

function JanelaFecharCorte({ card, aoFechar }: { card: CardKanban; aoFechar: () => void }) {
  const fechar = useFecharCorte();
  const faltam = (card.etiquetas ?? 0) - (card.bipadas ?? 0);
  return (
    <JanelaFormulario
      aberta
      titulo={`Fechar o corte da ${card.codigo}`}
      textoSalvar="Fechar corte"
      processando={fechar.isPending}
      erro={fechar.error ? mensagemDeErro(fechar.error) : null}
      aoFechar={aoFechar}
      aoSalvar={() => fechar.mutate({ id: card.id }, { onSuccess: aoFechar })}
    >
      <p>
        {faltam > 0
          ? `${faltam} etiqueta(s) ainda não foram bipadas. Elas ficam como bipadas por você e o corte fecha.`
          : "Todas as etiquetas já foram bipadas."}{" "}
        Fica registrado na auditoria.
      </p>
    </JanelaFormulario>
  );
}

function JanelaFecharEnvio({
  envio,
  aoFechar,
}: {
  envio: { id: number; codigo: string; faccionista: string };
  aoFechar: () => void;
}) {
  const fechar = useFecharEnvio();
  return (
    <JanelaFormulario
      aberta
      titulo={`Fechar o ${envio.codigo}`}
      textoSalvar="Saiu para a facção"
      processando={fechar.isPending}
      erro={fechar.error ? mensagemDeErro(fechar.error) : null}
      aoFechar={aoFechar}
      aoSalvar={() => fechar.mutate({ id: envio.id }, { onSuccess: aoFechar })}
    >
      <p>
        Os pacotes do envio saem para a facção <b>{envio.faccionista}</b>. Depois disso não dá para tirar
        pacote. O romaneio é impresso em PCP › Facções.
      </p>
    </JanelaFormulario>
  );
}

const hoje = () => new Date().toLocaleDateString("sv-SE");

/** Estoque 2 → Outsourcing: escolhe um envio que está montando (da mesma OP) ou começa um novo. */
function JanelaEnvio({ arrasto, aoFechar }: { arrasto: Arrasto; aoFechar: () => void }) {
  const mover = useMover();
  const { data: opcoes, isLoading } = useOpcoesEnvio(true);
  const envios = (opcoes?.montando ?? []).filter((e) => !e.op || e.op.id === arrasto.card.op_id);
  const [escolhido, setEscolhido] = useState<number | "novo" | null>(null);
  const [novo, setNovo] = useState({ faccionista: "", tipo_peca: "", valor_unitario: "", prazo_retorno: "" });
  const modo = escolhido ?? (envios.length ? envios[0].id : "novo");
  const pacote = arrasto.card.pacote;
  const [falta, setFalta] = useState<string | null>(null);

  function salvar() {
    if (modo === "novo" && (!novo.faccionista || !novo.valor_unitario || !novo.prazo_retorno)) {
      setFalta("Escolha a facção e informe o valor por peça e o prazo de retorno.");
      return;
    }
    setFalta(null);
    const base = { tipo: "pacote" as const, id: arrasto.id, para: "outsourcing" };
    mover.mutate(
      modo === "novo"
        ? {
            ...base,
            novo_envio: {
              faccionista: Number(novo.faccionista),
              tipo_peca: novo.tipo_peca,
              valor_unitario: novo.valor_unitario.replace(",", "."),
              prazo_retorno: novo.prazo_retorno,
            },
          }
        : { ...base, envio: modo },
      { onSuccess: aoFechar },
    );
  }

  return (
    <JanelaFormulario
      aberta
      titulo={`${arrasto.card.codigo} · Pacote ${pacote?.numero ?? ""} para a facção`}
      textoSalvar="Mandar para a facção"
      processando={mover.isPending}
      erro={falta ?? (mover.error ? mensagemDeErro(mover.error) : null)}
      aoFechar={aoFechar}
      aoSalvar={salvar}
    >
      {isLoading ? (
        <p>Carregando…</p>
      ) : (
        <div className="janela-envio">
          {envios.length > 0 && (
            <fieldset>
              <legend>Envio</legend>
              {envios.map((e) => (
                <label key={e.id} className="opcao">
                  <input type="radio" checked={modo === e.id} onChange={() => setEscolhido(e.id)} />
                  <span>
                    <b>{e.codigo}</b> · {e.faccionista.nome} · {e.enviadas} pç · R${" "}
                    {Number(e.valor_unitario).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}/pç
                  </span>
                </label>
              ))}
              <label className="opcao">
                <input type="radio" checked={modo === "novo"} onChange={() => setEscolhido("novo")} />
                <span>Começar um envio novo</span>
              </label>
            </fieldset>
          )}
          {modo === "novo" && (
            <div className="campos-envio">
              <div className="campo">
                <label htmlFor="env-faccao">Facção</label>
                <select
                  id="env-faccao"
                  value={novo.faccionista}
                  onChange={(e) => setNovo({ ...novo, faccionista: e.target.value })}
                >
                  <option value="">Escolha…</option>
                  {opcoes?.faccionistas.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div className="campo">
                <label htmlFor="env-tipo">Tipo de peça</label>
                <select
                  id="env-tipo"
                  value={novo.tipo_peca}
                  onChange={(e) => {
                    const preco = opcoes?.tipos_peca.find((t) => t.tipo_peca === e.target.value);
                    setNovo({
                      ...novo,
                      tipo_peca: e.target.value,
                      valor_unitario: preco?.valor ? preco.valor.replace(".", ",") : novo.valor_unitario,
                    });
                  }}
                >
                  <option value="">—</option>
                  {opcoes?.tipos_peca.map((t) => (
                    <option key={t.tipo_peca} value={t.tipo_peca}>
                      {t.tipo_peca}
                    </option>
                  ))}
                </select>
              </div>
              <div className="campo">
                <label htmlFor="env-valor">Valor por peça (R$)</label>
                <input
                  id="env-valor"
                  inputMode="decimal"
                  value={novo.valor_unitario}
                  onChange={(e) =>
                    setNovo({ ...novo, valor_unitario: e.target.value.replace(/[^\d,.]/g, "") })
                  }
                />
              </div>
              <div className="campo">
                <label htmlFor="env-prazo">Prazo de retorno</label>
                <input
                  id="env-prazo"
                  type="date"
                  min={hoje()}
                  value={novo.prazo_retorno}
                  onChange={(e) => setNovo({ ...novo, prazo_retorno: e.target.value })}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </JanelaFormulario>
  );
}
