import { Maximize, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";

import { useProducaoTv, type Acumulado, type FaixaTv } from "./producao_api";

import "./producao.css";

const numero = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

function useRelogio() {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setAgora(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return agora;
}

function porHora(valor: number | null) {
  return valor === null ? "—" : numero.format(valor);
}

/**
 * TV → Produção hora a hora: peças de cada célula em cada faixa do dia (apontamento do tablet), com os
 * acumulados do dia e do mês. Por enquanto só o real: a meta entra quando a conta for definida.
 * `naTv`: aberta pela TV ativada em Cadastros → TVs (sem usuário logado).
 */
export function TvProducao({ naTv = false }: { naTv?: boolean }) {
  const { data, isError, dataUpdatedAt } = useProducaoTv(naTv);
  const relogio = useRelogio();
  const [telaCheia, setTelaCheia] = useState(() => Boolean(document.fullscreenElement));

  useEffect(() => {
    const aoMudar = () => setTelaCheia(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", aoMudar);
    return () => document.removeEventListener("fullscreenchange", aoMudar);
  }, []);

  return (
    <div className="tv-producao">
      <header>
        <h1>
          Produção hora a hora
          {data && (
            <span className="data">
              {new Date(`${data.data}T12:00:00`).toLocaleDateString("pt-BR", {
                weekday: "long",
                day: "2-digit",
                month: "2-digit",
              })}
            </span>
          )}
        </h1>
        <div className="status">
          {isError && (
            <span className="sem-conexao">
              <WifiOff size={22} />
              Sem conexão · atualizado às{" "}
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
        <p className="carregando">{isError ? "Não foi possível carregar a produção." : "Carregando…"}</p>
      ) : (
        <main>
          <section className="indicadores" aria-label="Resumo">
            <Indicador titulo="Peças hoje" valor={numero.format(data.dia.pecas)} />
            <Indicador titulo="Peças por hora hoje" valor={porHora(data.dia.pecas_hora)} destaque />
            <Indicador titulo="Peças no mês" valor={numero.format(data.mes.pecas)} />
            <Indicador titulo="Peças por hora no mês" valor={porHora(data.mes.pecas_hora)} />
          </section>

          {data.faixas.length === 0 ? (
            <p className="carregando">Hoje não tem horário de produção cadastrado.</p>
          ) : data.celulas.length === 0 ? (
            <p className="carregando">Nenhuma célula cadastrada na Produção.</p>
          ) : (
            <div className="grade">
              <table>
                <thead>
                  <tr>
                    <th className="celula">Célula</th>
                    {data.faixas.map((f) => (
                      <th key={f.inicio} className={`faixa ${f.situacao}`}>
                        {f.inicio}
                        <small>{f.fim}</small>
                      </th>
                    ))}
                    <th className="acumulado">Hoje</th>
                    <th className="acumulado">Pç/h hoje</th>
                    <th className="acumulado">Mês</th>
                    <th className="acumulado">Pç/h mês</th>
                  </tr>
                </thead>
                <tbody>
                  {data.celulas.map((c) => (
                    <tr key={c.id}>
                      <th className="celula">{c.nome}</th>
                      {data.faixas.map((f, i) => (
                        <ValorFaixa key={f.inicio} faixa={f} valor={c.faixas[i]} />
                      ))}
                      <Acumulados dia={c.dia} mes={c.mes} />
                    </tr>
                  ))}
                </tbody>
                {data.celulas.length > 1 && (
                  <tfoot>
                    <tr>
                      <th className="celula">Total</th>
                      {data.faixas.map((f) => (
                        <td key={f.inicio} className={`faixa ${f.situacao}`}>
                          {f.situacao === "futura" ? "" : numero.format(f.total)}
                        </td>
                      ))}
                      <Acumulados dia={data.dia} mes={data.mes} />
                    </tr>
                  </tfoot>
                )}
              </table>
              <p className="legenda">
                <span className="marca pendente">—</span> faixa que já passou sem contagem no tablet · Peças
                por hora = peças ÷ horas das faixas contadas · Meta: em definição
              </p>
            </div>
          )}
        </main>
      )}
    </div>
  );
}

function Indicador({ titulo, valor, destaque }: { titulo: string; valor: string; destaque?: boolean }) {
  return (
    <div className={`indicador${destaque ? " destaque" : ""}`}>
      <span className="titulo">{titulo}</span>
      <span className="valor">{valor}</span>
    </div>
  );
}

function ValorFaixa({ faixa, valor }: { faixa: FaixaTv; valor: number | null }) {
  if (valor !== null) return <td className={`faixa ${faixa.situacao}`}>{numero.format(valor)}</td>;
  if (faixa.situacao === "passada") {
    return (
      <td className="faixa passada pendente" title="Faixa sem contagem">
        —
      </td>
    );
  }
  return <td className={`faixa ${faixa.situacao}`} />;
}

function Acumulados({ dia, mes }: { dia: Acumulado; mes: Acumulado }) {
  return (
    <>
      <td className="acumulado">{numero.format(dia.pecas)}</td>
      <td className="acumulado forte">{porHora(dia.pecas_hora)}</td>
      <td className="acumulado">{numero.format(mes.pecas)}</td>
      <td className="acumulado">{porHora(mes.pecas_hora)}</td>
    </>
  );
}
