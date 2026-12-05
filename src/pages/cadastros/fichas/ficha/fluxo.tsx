import { mensagemDeErro } from "@/shared";
import { ArrowDown, ArrowRight, ArrowUp, Pencil, X } from "lucide-react";
import { Fragment, useState } from "react";

import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import { useSetores } from "../../setores/setores_api";
import { useFluxo, type Ficha } from "../fichas_api";

/** Fluxo de produção: setores por onde a peça passa, na ordem. A ficha nasce com todos os setores ativos. */
export function SecaoFluxo({ ficha, podeEditar }: { ficha: Ficha; podeEditar: boolean }) {
  const [editando, setEditando] = useState(false);

  return (
    <section className="cartao bloco">
      <div className="titulo-bloco">
        <h2>Fluxo de produção</h2>
        {podeEditar && (
          <button className="botao botao-secundario botao-pequeno" onClick={() => setEditando(true)}>
            <Pencil size={14} />
            Editar
          </button>
        )}
      </div>
      {ficha.fluxo.length === 0 ? (
        <p className="ajuda-bloco">Nenhum setor no fluxo.</p>
      ) : (
        <ol className="fluxo">
          {ficha.fluxo.map((etapa, i) => (
            <Fragment key={etapa.setor}>
              {i > 0 && <ArrowRight size={14} aria-hidden className="seta" />}
              <li>
                {i + 1} - {etapa.nome}
              </li>
            </Fragment>
          ))}
        </ol>
      )}
      {editando && <JanelaFluxo ficha={ficha} aoFechar={() => setEditando(false)} />}
    </section>
  );
}

function JanelaFluxo({ ficha, aoFechar }: { ficha: Ficha; aoFechar: () => void }) {
  const { data: setores } = useSetores();
  const salvar = useFluxo(ficha.id);
  const [etapas, setEtapas] = useState(ficha.fluxo.map((e) => e.setor));
  const nome = (id: number) =>
    setores?.find((s) => s.id === id)?.nome ?? ficha.fluxo.find((e) => e.setor === id)?.nome ?? "";
  const disponiveis = setores?.filter((s) => s.ativo && !etapas.includes(s.id)) ?? [];

  function mover(indice: number, delta: number) {
    setEtapas((atual) => {
      const novo = [...atual];
      [novo[indice], novo[indice + delta]] = [novo[indice + delta], novo[indice]];
      return novo;
    });
  }

  return (
    <JanelaFormulario
      aberta
      titulo="Fluxo de produção"
      processando={salvar.isPending}
      erro={salvar.error ? mensagemDeErro(salvar.error) : null}
      aoSalvar={() => salvar.mutate(etapas, { onSuccess: aoFechar })}
      aoFechar={aoFechar}
    >
      <p className="ajuda-janela">Setores por onde a peça passa, na ordem.</p>
      <ol className="lista-ordenavel">
        {etapas.map((id, i) => (
          <li key={id}>
            <span>
              {i + 1} - {nome(id)}
            </span>
            <button
              type="button"
              className="botao-link"
              aria-label="Subir"
              disabled={i === 0}
              onClick={() => mover(i, -1)}
            >
              <ArrowUp size={14} />
            </button>
            <button
              type="button"
              className="botao-link"
              aria-label="Descer"
              disabled={i === etapas.length - 1}
              onClick={() => mover(i, 1)}
            >
              <ArrowDown size={14} />
            </button>
            <button
              type="button"
              className="botao-link perigo"
              aria-label={`Tirar ${nome(id)}`}
              onClick={() => setEtapas((atual) => atual.filter((s) => s !== id))}
            >
              <X size={14} />
            </button>
          </li>
        ))}
      </ol>
      {disponiveis.length > 0 && (
        <div className="campo">
          <label htmlFor="fluxo-incluir">Incluir setor</label>
          <select
            id="fluxo-incluir"
            value=""
            onChange={(e) => e.target.value && setEtapas((atual) => [...atual, Number(e.target.value)])}
          >
            <option value="">Escolha…</option>
            {disponiveis.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nome}
              </option>
            ))}
          </select>
        </div>
      )}
    </JanelaFormulario>
  );
}
