import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { mensagemDeErro } from "@/shared";
import { useState } from "react";

import { api } from "@/api";

import "./configuracoes.css";

/** Espelha ConfiguracaoComprasView (apps/lojas/api/views_compras.py). */
interface ConfigCompras {
  automatica: boolean;
  limite_por_solicitacao: string;
  teto_mensal: string;
  palavras_sempre: string;
  atualizado_em: string;
}

const CHAVE = ["admin", "configuracao-compras"];
const CHAVE_MINIMO = ["admin", "configuracao-minimo"];

/** Espelha ConfiguracaoMinimoView (apps/estoque/api/views.py). */
interface ConfigMinimo {
  periodo_dias: number;
  dias_reposicao: number;
  margem: number;
  diferenca_percentual: number;
  diferenca_pecas: number;
}

const CAMPOS_MINIMO: { campo: keyof ConfigMinimo; rotulo: string; min: number }[] = [
  { campo: "periodo_dias", rotulo: "Período analisado (dias)", min: 7 },
  { campo: "dias_reposicao", rotulo: "Dias de reposição", min: 1 },
  { campo: "margem", rotulo: "Margem (%)", min: 0 },
  { campo: "diferenca_percentual", rotulo: "Diferença mínima (%)", min: 0 },
  { campo: "diferenca_pecas", rotulo: "Diferença mínima (peças)", min: 0 },
];

/** Admin › Configurações: parâmetros gerais (aprovação automática das compras e sugestão de estoque mínimo). */
export function AdminConfiguracoes() {
  const { data, error } = useQuery({
    queryKey: CHAVE,
    queryFn: ({ signal }) => api.get<ConfigCompras>("/lojas/configuracao-compras/", { sinal: signal }),
  });
  const minimo = useQuery({
    queryKey: CHAVE_MINIMO,
    queryFn: ({ signal }) => api.get<ConfigMinimo>("/estoque/configuracao-minimo/", { sinal: signal }),
  });
  return (
    <div className="pagina-admin-configuracoes">
      <div className="cabecalho-pagina">
        <div>
          <h1>Configurações</h1>
          <p>Parâmetros gerais do sistema.</p>
        </div>
      </div>
      {error && <div className="alerta-erro">{mensagemDeErro(error, "Não foi possível carregar.")}</div>}
      {data && <RegrasCompras key={data.atualizado_em} config={data} />}
      {minimo.data && <RegrasMinimo key={JSON.stringify(minimo.data)} config={minimo.data} />}
    </div>
  );
}

function RegrasMinimo({ config }: { config: ConfigMinimo }) {
  const cliente = useQueryClient();
  const [valores, setValores] = useState(config);
  const salvar = useMutation({
    mutationFn: (dados: ConfigMinimo) => api.patch<ConfigMinimo>("/estoque/configuracao-minimo/", dados),
    onSuccess: (novo) => cliente.setQueryData(CHAVE_MINIMO, novo),
  });
  const mudou = CAMPOS_MINIMO.some(({ campo }) => Number(valores[campo]) !== config[campo]);
  return (
    <section className="cartao bloco-config">
      <h2>Sugestão de estoque mínimo</h2>
      <p className="ajuda">
        Toda segunda de madrugada o sistema olha as saídas por picking do período e calcula: média por dia ×
        dias de reposição × (1 + margem). Só vira sugestão em <strong>Estoque › Sugestões de mínimo</strong>{" "}
        se a diferença para o mínimo atual passar do percentual e das peças abaixo.
      </p>
      <div className="grade-config">
        {CAMPOS_MINIMO.map(({ campo, rotulo, min }) => (
          <div className="campo" key={campo}>
            <label htmlFor={`cfg-${campo}`}>{rotulo}</label>
            <input
              id={`cfg-${campo}`}
              type="number"
              min={min}
              value={valores[campo]}
              onChange={(e) => setValores({ ...valores, [campo]: Number(e.target.value) })}
            />
          </div>
        ))}
      </div>
      {salvar.error && <div className="alerta-erro">{mensagemDeErro(salvar.error)}</div>}
      <div className="rodape-config">
        <span className="ajuda">
          {salvar.isSuccess && !mudou ? "Salvo." : mudou ? "Alterado, não salvo." : ""}
        </span>
        <button
          className="botao botao-primario"
          disabled={!mudou || salvar.isPending}
          onClick={() => salvar.mutate(valores)}
        >
          {salvar.isPending ? "Salvando…" : "Salvar"}
        </button>
      </div>
    </section>
  );
}

function RegrasCompras({ config }: { config: ConfigCompras }) {
  const cliente = useQueryClient();
  const [valores, setValores] = useState(config);
  const salvar = useMutation({
    mutationFn: (dados: Partial<ConfigCompras>) =>
      api.patch<ConfigCompras>("/lojas/configuracao-compras/", dados),
    onSuccess: (novo) => cliente.setQueryData(CHAVE, novo),
  });
  const mudou =
    valores.automatica !== config.automatica ||
    Number(valores.limite_por_solicitacao) !== Number(config.limite_por_solicitacao) ||
    Number(valores.teto_mensal) !== Number(config.teto_mensal) ||
    valores.palavras_sempre !== config.palavras_sempre;

  return (
    <section className="cartao bloco-config">
      <h2>Aprovação automática das solicitações de compra</h2>
      <p className="ajuda">
        A solicitação é aprovada sozinha se o valor estiver dentro do limite e a soma das aprovações
        automáticas do mês, com ela, não passar do teto. Se todos os itens tiverem uma das palavras abaixo
        (ex.: TARJETA), é sempre aprovada e não conta no teto. O resto vai para <strong>Aprovações</strong>.
      </p>
      <label className="campo-check">
        <input
          type="checkbox"
          checked={valores.automatica}
          onChange={(e) => setValores({ ...valores, automatica: e.target.checked })}
        />
        Aprovação automática ligada (desligada: tudo vai para Aprovações)
      </label>
      <div className="grade-config">
        <div className="campo">
          <label htmlFor="cfg-limite">Limite por solicitação (R$)</label>
          <input
            id="cfg-limite"
            type="number"
            min={0}
            step="0.01"
            value={valores.limite_por_solicitacao}
            onChange={(e) => setValores({ ...valores, limite_por_solicitacao: e.target.value })}
          />
        </div>
        <div className="campo">
          <label htmlFor="cfg-teto">Teto mensal das automáticas (R$)</label>
          <input
            id="cfg-teto"
            type="number"
            min={0}
            step="0.01"
            value={valores.teto_mensal}
            onChange={(e) => setValores({ ...valores, teto_mensal: e.target.value })}
          />
        </div>
        <div className="campo largo">
          <label htmlFor="cfg-palavras">
            Itens sempre aprovados (palavras na descrição, separadas por vírgula)
          </label>
          <input
            id="cfg-palavras"
            maxLength={300}
            value={valores.palavras_sempre}
            onChange={(e) => setValores({ ...valores, palavras_sempre: e.target.value })}
          />
        </div>
      </div>
      {salvar.error && <div className="alerta-erro">{mensagemDeErro(salvar.error)}</div>}
      <div className="rodape-config">
        <span className="ajuda">
          {salvar.isSuccess && !mudou ? "Salvo." : mudou ? "Alterado, não salvo." : ""}
        </span>
        <button
          className="botao botao-primario"
          disabled={!mudou || salvar.isPending}
          onClick={() =>
            salvar.mutate({
              automatica: valores.automatica,
              limite_por_solicitacao: valores.limite_por_solicitacao,
              teto_mensal: valores.teto_mensal,
              palavras_sempre: valores.palavras_sempre,
            })
          }
        >
          {salvar.isPending ? "Salvando…" : "Salvar"}
        </button>
      </div>
    </section>
  );
}
