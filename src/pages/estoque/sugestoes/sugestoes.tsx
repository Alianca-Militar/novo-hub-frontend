import { mensagemDeErro } from "@/shared";
import { Calculator, Check, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import {
  dataHora,
  nomeProduto,
  useAcaoSugestao,
  useSugestoesMinimo,
  type SugestaoMinimo,
} from "../estoque_api";

const numero = (v: number | string) => Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 2 });

/** Estoque › Sugestões de mínimo: o mínimo calculado pelas saídas; quem tem "aprovar" aceita, muda ou recusa. */
export function SugestoesMinimo() {
  const [situacao, setSituacao] = useState<"pendente" | "decididas">("pendente");
  const { data, error, isPending } = useSugestoesMinimo(situacao);
  const acao = useAcaoSugestao();
  const pode = usePermissao("estoque")("aprovar");
  const [mudando, setMudando] = useState<SugestaoMinimo | null>(null);
  const cfg = data?.configuracao;
  const pendente = situacao === "pendente";

  return (
    <div>
      <div className="filtros">
        <select
          aria-label="Situação"
          value={situacao}
          onChange={(e) => setSituacao(e.target.value as "pendente" | "decididas")}
        >
          <option value="pendente">Pendentes</option>
          <option value="decididas">Aceitas e recusadas</option>
        </select>
        <p className="ajuda">
          {cfg &&
            `Saídas por picking dos últimos ${cfg.periodo_dias} dias: média/dia × ${cfg.dias_reposicao} dias × (1 + ${cfg.margem}%). `}
          Último cálculo: {dataHora(data?.ultimo_calculo ?? null)} (roda toda segunda; regras em Admin ›
          Configurações).
        </p>
        {pode && (
          <button
            className="botao botao-secundario direita"
            disabled={acao.isPending}
            onClick={() => acao.mutate({ caminho: "calcular/" })}
          >
            <Calculator size={16} /> Calcular agora
          </button>
        )}
      </div>

      {(error || acao.error) && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error ?? acao.error, "Não foi possível carregar as sugestões.")}
        </div>
      )}

      <div className="cartao tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>SKU</th>
              <th>Produto</th>
              <th className="numero">Saída no período</th>
              <th className="numero">Média/dia</th>
              <th className="numero">Mínimo atual</th>
              <th className="numero">Sugerido</th>
              <th className="numero">Crítico</th>
              <th>{pendente ? "" : "Decisão"}</th>
            </tr>
          </thead>
          <tbody>
            {(data?.sugestoes.length ?? 0) === 0 && (
              <tr>
                <td className="vazio" colSpan={8}>
                  {isPending
                    ? "Carregando…"
                    : pendente
                      ? "Nenhuma sugestão pendente."
                      : "Nada decidido ainda."}
                </td>
              </tr>
            )}
            {data?.sugestoes.map((s) => (
              <tr key={s.id}>
                <td>
                  <Link to={`/estoque/produtos/${s.produto.id}`}>{s.produto.codigo}</Link>
                </td>
                <td>{nomeProduto(s.produto)}</td>
                <td className="numero">{s.saida_periodo}</td>
                <td className="numero">{s.sem_saida ? "—" : numero(s.media_dia)}</td>
                <td className="numero">{s.minimo_atual}</td>
                <td className="numero">
                  {s.sem_saida ? (
                    <span className="etiqueta neutra">sem saída em {s.periodo_dias} dias</span>
                  ) : (
                    <strong>{s.minimo_sugerido}</strong>
                  )}
                </td>
                <td className="numero">
                  {s.critico_atual}
                  {s.critico_sugerido !== null && ` → ${s.critico_sugerido}`}
                </td>
                <td className="acoes">
                  {pendente ? (
                    pode && (
                      <>
                        {!s.sem_saida && (
                          <button
                            className="botao-link"
                            title="Aceitar o sugerido"
                            disabled={acao.isPending}
                            onClick={() => acao.mutate({ caminho: `${s.id}/aceitar/` })}
                          >
                            <Check size={16} />
                          </button>
                        )}
                        <button className="botao-link" onClick={() => setMudando(s)}>
                          Outro valor
                        </button>
                        <button
                          className="botao-link"
                          title={s.sem_saida ? "Manter o mínimo" : "Recusar"}
                          disabled={acao.isPending}
                          onClick={() => acao.mutate({ caminho: `${s.id}/recusar/` })}
                        >
                          <X size={16} />
                        </button>
                      </>
                    )
                  ) : (
                    <small>
                      {s.status_rotulo}
                      {s.minimo_aplicado !== null && ` (${s.minimo_aplicado}/${s.critico_aplicado})`} ·{" "}
                      {s.decidida_por} em {dataHora(s.decidida_em)}
                    </small>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {mudando && <JanelaValor sugestao={mudando} aoFechar={() => setMudando(null)} />}
    </div>
  );
}

function JanelaValor({ sugestao, aoFechar }: { sugestao: SugestaoMinimo; aoFechar: () => void }) {
  const acao = useAcaoSugestao();
  const [minimo, setMinimo] = useState(String(sugestao.minimo_sugerido ?? sugestao.minimo_atual));
  const [critico, setCritico] = useState("");
  return (
    <JanelaFormulario
      aberta
      titulo={`Mínimo de ${sugestao.produto.codigo}`}
      textoSalvar="Aplicar"
      processando={acao.isPending}
      erro={acao.error ? mensagemDeErro(acao.error) : null}
      aoSalvar={() =>
        acao.mutate(
          {
            caminho: `${sugestao.id}/aceitar/`,
            dados: { minimo: Number(minimo), critico: critico === "" ? null : Number(critico) },
          },
          { onSuccess: aoFechar },
        )
      }
      aoFechar={aoFechar}
    >
      <p className="ajuda">
        Hoje: mínimo {sugestao.minimo_atual}, crítico {sugestao.critico_atual}. Saíram{" "}
        {sugestao.saida_periodo} peças em {sugestao.periodo_dias} dias.
      </p>
      <div className="campo">
        <label htmlFor="sug-minimo">Mínimo novo</label>
        <input
          id="sug-minimo"
          type="number"
          min={0}
          value={minimo}
          onChange={(e) => setMinimo(e.target.value)}
        />
      </div>
      <div className="campo">
        <label htmlFor="sug-critico">Crítico novo (vazio: mesma proporção de hoje)</label>
        <input
          id="sug-critico"
          type="number"
          min={0}
          value={critico}
          onChange={(e) => setCritico(e.target.value)}
        />
      </div>
    </JanelaFormulario>
  );
}
