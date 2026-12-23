import { mensagemDeErro } from "@/shared";
import { Pencil, Search, X } from "lucide-react";
import { useState } from "react";

import { usePermissao } from "@/auth/use_permissao";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import {
  hoje,
  useApontamentosDoDia,
  useBuscarReferencias,
  useCorrigirApontamento,
  type FaixaApontada,
  type ReferenciaResumo,
} from "./produtividade_api";

import "./produtividade.css";

const SITUACAO: Record<FaixaApontada["situacao"], string> = {
  futura: "—",
  atual: "em andamento",
  pendente: "não lançada",
  lancada: "",
};

/**
 * PCP → Apontamentos: o que cada célula lançou no tablet, faixa a faixa, num dia. O PCP corrige (ou lança o
 * que faltou) — a correção vai para a auditoria.
 */
export function Apontamentos() {
  const pode = usePermissao("pcp");
  const [data, setData] = useState(hoje);
  const { data: dia, isFetching, error } = useApontamentosDoDia(data);
  const [editando, setEditando] = useState<{
    celula: { id: number; nome: string };
    faixa: FaixaApontada;
  } | null>(null);

  return (
    <div className="pagina-produtividade">
      <p className="ajuda">
        Contagem hora a hora lançada no tablet de cada célula (coletor › Produção › Apontamento por hora). O
        tablet corrige só no mesmo dia; depois, a correção é aqui (fica na auditoria).
      </p>
      <div className="filtros">
        <label>
          Dia{" "}
          <input
            type="date"
            value={data}
            max={hoje()}
            onChange={(e) => e.target.value && setData(e.target.value)}
          />
        </label>
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar os apontamentos.")}
        </div>
      )}
      {dia && dia.celulas.length === 0 && (
        <p className="cartao vazio">Nenhuma estação de Produção (célula) cadastrada.</p>
      )}

      <div className={`celulas${isFetching ? " atualizando" : ""}`}>
        {dia?.celulas.map((celula) => {
          const total = celula.faixas.reduce((soma, f) => soma + f.total, 0);
          return (
            <section key={celula.id} className="cartao celula">
              <h3>
                {celula.nome} <span>{total} peças</span>
              </h3>
              {celula.faixas.length === 0 ? (
                <p className="vazio">Sem faixa produtiva neste dia.</p>
              ) : (
                <table className="tabela">
                  <thead>
                    <tr>
                      <th>Faixa</th>
                      <th>Peças por referência</th>
                      <th className="numero">Total</th>
                      <th>Lançado por</th>
                      <th aria-label="Ações" />
                    </tr>
                  </thead>
                  <tbody>
                    {celula.faixas.map((faixa) => (
                      <tr key={faixa.inicio} className={faixa.situacao === "pendente" ? "pendente" : ""}>
                        <td className="hora">
                          {faixa.inicio}–{faixa.fim}
                        </td>
                        <td>
                          {faixa.situacao === "lancada"
                            ? faixa.linhas.length
                              ? faixa.linhas.map((l) => `${l.referencia.codigo}: ${l.quantidade}`).join(" · ")
                              : "Sem produção"
                            : SITUACAO[faixa.situacao]}
                        </td>
                        <td className="numero">{faixa.situacao === "lancada" ? faixa.total : ""}</td>
                        <td>{faixa.lancado_por ?? ""}</td>
                        <td className="acoes">
                          {pode("editar") && faixa.situacao !== "futura" && (
                            <button className="botao-link" onClick={() => setEditando({ celula, faixa })}>
                              <Pencil size={14} />
                              {faixa.situacao === "lancada" ? "Corrigir" : "Lançar"}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          );
        })}
      </div>

      {editando && (
        <JanelaCorrecao
          data={data}
          celula={editando.celula}
          faixa={editando.faixa}
          aoFechar={() => setEditando(null)}
        />
      )}
    </div>
  );
}

function JanelaCorrecao({
  data,
  celula,
  faixa,
  aoFechar,
}: {
  data: string;
  celula: { id: number; nome: string };
  faixa: FaixaApontada;
  aoFechar: () => void;
}) {
  const corrigir = useCorrigirApontamento();
  const [linhas, setLinhas] = useState<{ referencia: ReferenciaResumo; quantidade: string }[]>(() =>
    faixa.linhas.map((l) => ({ referencia: l.referencia, quantidade: String(l.quantidade) })),
  );
  const [busca, setBusca] = useState("");
  const achadas = useBuscarReferencias(busca);

  return (
    <JanelaFormulario
      aberta
      titulo={`${celula.nome} · ${faixa.inicio}–${faixa.fim}`}
      textoSalvar="Salvar correção"
      processando={corrigir.isPending}
      erro={corrigir.error ? mensagemDeErro(corrigir.error) : null}
      aoFechar={aoFechar}
      aoSalvar={() =>
        corrigir.mutate(
          {
            estacao: celula.id,
            data,
            inicio: faixa.inicio,
            linhas: linhas
              .map((l) => ({ referencia: l.referencia.id, quantidade: Number(l.quantidade) || 0 }))
              .filter((l) => l.quantidade > 0),
          },
          { onSuccess: aoFechar },
        )
      }
    >
      <p className="ajuda-janela">Sem nenhuma linha com peças = a célula não produziu nesta faixa.</p>
      <ul className="linhas-correcao">
        {linhas.map((linha, i) => (
          <li key={linha.referencia.id}>
            <span>
              <strong>{linha.referencia.codigo}</strong> {linha.referencia.descricao}
            </span>
            <input
              inputMode="numeric"
              aria-label={`Peças de ${linha.referencia.codigo}`}
              value={linha.quantidade}
              onChange={(e) =>
                setLinhas((atual) =>
                  atual.map((l, j) =>
                    j === i ? { ...l, quantidade: e.target.value.replace(/\D/g, "") } : l,
                  ),
                )
              }
            />
            <button
              type="button"
              className="botao-link perigo"
              aria-label={`Tirar ${linha.referencia.codigo}`}
              onClick={() => setLinhas((atual) => atual.filter((_, j) => j !== i))}
            >
              <X size={16} />
            </button>
          </li>
        ))}
      </ul>
      <div className="campo">
        <label htmlFor="correcao-busca">Incluir referência</label>
        <div className="busca-referencia">
          <Search size={16} />
          <input
            id="correcao-busca"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Código ou descrição"
          />
        </div>
        {achadas.data && (
          <ul className="achadas">
            {achadas.data
              .filter((a) => !linhas.some((l) => l.referencia.id === a.id))
              .map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    className="botao-link"
                    onClick={() => {
                      setLinhas((atual) => [...atual, { referencia: a, quantidade: "" }]);
                      setBusca("");
                    }}
                  >
                    {a.codigo} · {a.descricao}
                  </button>
                </li>
              ))}
          </ul>
        )}
      </div>
    </JanelaFormulario>
  );
}
