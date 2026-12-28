import { Maximize, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";

import { useKanban, type CardKanban, type ColunaKanban } from "./kanban_api";

import "./kanban.css";

/**
 * Tempo na etapa a partir do qual o card fica amarelo (atenção) e vermelho (parado).
 * PROVISÓRIO: os limites de verdade (talvez por setor) ainda vão ser definidos.
 */
const HORAS_ATENCAO = 4;
const HORAS_PARADO = 8;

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

function useAgora(intervalo = 30_000) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setAgora(Date.now()), intervalo);
    return () => window.clearInterval(id);
  }, [intervalo]);
  return agora;
}

/** 135 min → "2h15"; 40 min → "40 min"; 2 dias → "2d 3h". */
function duracao(minutos: number) {
  if (minutos < 60) return `${Math.max(0, Math.floor(minutos))} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `${horas}h${String(Math.floor(minutos % 60)).padStart(2, "0")}`;
  return `${Math.floor(horas / 24)}d ${horas % 24}h`;
}

/**
 * TV → Kanban da produção: uma coluna por etapa, em tela cheia, atualizando sozinho.
 * `naTv`: aberta pela TV ativada em Cadastros → TVs (sem usuário logado).
 */
export function TvKanban({ naTv = false }: { naTv?: boolean }) {
  const { data, isError, dataUpdatedAt } = useKanban(naTv);
  const agora = useAgora();
  const relogio = useAgora(1000);
  const [telaCheia, setTelaCheia] = useState(() => Boolean(document.fullscreenElement));

  useEffect(() => {
    const aoMudar = () => setTelaCheia(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", aoMudar);
    return () => document.removeEventListener("fullscreenchange", aoMudar);
  }, []);

  return (
    <div className="tv-kanban">
      <header>
        <h1>Kanban da produção</h1>
        <div className="status">
          {isError && (
            <span className="sem-conexao">
              <WifiOff size={22} />
              Sem conexão · último quadro às{" "}
              {new Date(dataUpdatedAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
          <span className="relogio">
            {new Date(relogio).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
          </span>
          {!telaCheia && (
            <button
              type="button"
              className="tela-cheia"
              onClick={() => document.documentElement.requestFullscreen().catch(() => undefined)}
            >
              <Maximize size={18} />
              Tela cheia
            </button>
          )}
        </div>
      </header>

      {!data ? (
        <p className="carregando">{isError ? "Não foi possível carregar o kanban." : "Carregando…"}</p>
      ) : (
        <main
          style={{
            gridTemplateColumns: `repeat(${data.colunas.length}, minmax(var(--largura-coluna), 1fr))`,
          }}
        >
          {data.colunas.map((coluna) => (
            <Coluna key={coluna.setor.codigo} coluna={coluna} agora={agora} />
          ))}
        </main>
      )}
    </div>
  );
}

function Coluna({ coluna, agora }: { coluna: ColunaKanban; agora: number }) {
  const { fechadas_hoje } = coluna.resumo;
  return (
    <section className={`coluna ${coluna.setor.tipo}`}>
      <h2>
        {coluna.setor.nome}
        <span className="contagem">{coluna.cards.length}</span>
      </h2>
      {fechadas_hoje !== undefined && <p className="resumo">Fechadas hoje: {fechadas_hoje}</p>}
      <div className="cards">
        {coluna.cards.map((card) => (
          <Card key={`${card.tipo}-${card.id}`} card={card} agora={agora} />
        ))}
      </div>
    </section>
  );
}

function Card({ card, agora }: { card: CardKanban; agora: number }) {
  const minutos = (agora - new Date(card.desde).getTime()) / 60_000;
  const alerta = minutos >= HORAS_PARADO * 60 ? "parado" : minutos >= HORAS_ATENCAO * 60 ? "atencao" : "";
  const variosSkus = new Set(card.pacotes.map((p) => p.sku)).size > 1;
  // Barra: etiquetas bipadas (corte) ou peças embaladas (embalagem).
  const [feito, total] =
    card.estado === "bipando"
      ? [card.bipadas ?? 0, card.etiquetas ?? 0]
      : card.estado === "embalando" || card.estado === "retornando"
        ? [card.embaladas ?? 0, card.pecas]
        : [0, 0];
  const progresso = total ? Math.round((feito / total) * 100) : null;

  return (
    <article className={`card ${card.estado} ${alerta}`}>
      <div className="topo">
        <strong>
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
        </span>
        <span className="pecas">
          {card.estado === "embalando" || card.estado === "retornando"
            ? `${card.embaladas ?? 0}/${card.pecas}`
            : card.pecas}{" "}
          pç
        </span>
      </div>
      {card.pacotes.length > 0 && (
        <ul className="pacotes">
          {card.pacotes.map((p) => (
            <li key={`${p.sku}-${p.numero}`} className={p.marcado ? "marcado" : ""}>
              {variosSkus && <b>{p.sku} · </b>}
              Pacote {p.numero} - {p.quantidade} pç
            </li>
          ))}
        </ul>
      )}
      {progresso !== null && (
        <div className="progresso">
          <div className="barra">
            <span style={{ width: `${progresso}%` }} />
          </div>
          <small>
            {feito}/{total}
          </small>
        </div>
      )}
    </article>
  );
}

/** Card de envio: a facção, a OP e o prazo (em vermelho se venceu). */
export function LinhaFaccao({ card }: { card: CardKanban }) {
  const prazo = card.prazo_retorno
    ? card.prazo_retorno.slice(8, 10) + "/" + card.prazo_retorno.slice(5, 7)
    : "";
  return (
    <p className={`faccao${card.atrasado ? " atrasado" : ""}`}>
      <b>{card.faccionista}</b> · {card.op_codigo}
      {prazo && ` · volta até ${prazo}`}
      {card.atrasado && " (atrasado)"}
    </p>
  );
}
