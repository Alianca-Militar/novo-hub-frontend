import { errosDosCampos, mensagemDeErro } from "@/shared";
import { Plus } from "lucide-react";
import { useState } from "react";

import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import { usePartes } from "../../partes/partes_api";
import { usePartesDaFicha, type Ficha, type ParteDaFicha } from "../fichas_api";

/** Partes do corte: partes da peça (cadastro de Partes da peça) e quantas vão em uma unidade. */
export function SecaoPartesCorte({ ficha, podeEditar }: { ficha: Ficha; podeEditar: boolean }) {
  // undefined = janela fechada; null = incluir; ParteDaFicha = alterar.
  const [editando, setEditando] = useState<ParteDaFicha | null | undefined>(undefined);
  const { partes, pecas_por_unidade } = ficha.totais;

  return (
    <section className="cartao bloco">
      <div className="titulo-bloco">
        <h2>
          Partes do corte{" "}
          <span>
            · {partes} {partes === 1 ? "parte" : "partes"}, {pecas_por_unidade}{" "}
            {pecas_por_unidade === 1 ? "peça" : "peças"} por unidade
          </span>
        </h2>
        {podeEditar && (
          <button className="botao botao-secundario botao-pequeno" onClick={() => setEditando(null)}>
            <Plus size={14} />
            Incluir
          </button>
        )}
      </div>
      {ficha.partes.length === 0 ? (
        <p className="ajuda-bloco">Nenhuma parte incluída.</p>
      ) : (
        <ul className="partes-corte">
          {ficha.partes.map((p) => (
            <li key={p.id}>
              {podeEditar ? (
                <button type="button" onClick={() => setEditando(p)} title="Alterar ou tirar">
                  <span>{p.parte_nome}</span>
                  <small>×{p.quantidade}</small>
                </button>
              ) : (
                <>
                  <span>{p.parte_nome}</span>
                  <small>×{p.quantidade}</small>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {editando !== undefined && (
        <JanelaParte
          key={editando?.id ?? "nova"}
          ficha={ficha}
          parte={editando ?? undefined}
          aoFechar={() => setEditando(undefined)}
        />
      )}
    </section>
  );
}

function JanelaParte({
  ficha,
  parte,
  aoFechar,
}: {
  ficha: Ficha;
  parte?: ParteDaFicha;
  aoFechar: () => void;
}) {
  const { data: cadastradas } = usePartes();
  const { salvar, excluir } = usePartesDaFicha(ficha.id);
  const [escolhida, setEscolhida] = useState<number | null>(parte?.parte ?? null);
  const [qtd, setQtd] = useState(String(parte?.quantidade ?? 1));
  const [faltando, setFaltando] = useState<string | null>(null);
  const erros = errosDosCampos(salvar.error);
  const naFicha = new Set(ficha.partes.filter((p) => p.id !== parte?.id).map((p) => p.parte));
  const opcoes = cadastradas?.filter((p) => (p.ativo && !naFicha.has(p.id)) || p.id === parte?.parte) ?? [];
  const erroGeral =
    faltando ??
    (excluir.error ? mensagemDeErro(excluir.error) : null) ??
    (salvar.error && Object.keys(erros).length === 0 ? mensagemDeErro(salvar.error) : null);

  function enviar() {
    if (escolhida === null) return setFaltando("Escolha a parte.");
    setFaltando(null);
    salvar.mutate(
      { id: parte?.id, dados: { parte: escolhida, quantidade: Number(qtd) || 1 } },
      { onSuccess: aoFechar },
    );
  }

  return (
    <JanelaFormulario
      aberta
      titulo={parte ? `Alterar ${parte.parte_nome}` : "Incluir parte do corte"}
      textoSalvar={parte ? "Salvar" : "Incluir"}
      processando={salvar.isPending || excluir.isPending}
      erro={erroGeral}
      aoSalvar={enviar}
      aoFechar={aoFechar}
    >
      <div className="campo">
        <label htmlFor="parte-corte">Parte da peça</label>
        <select
          id="parte-corte"
          value={escolhida ?? ""}
          onChange={(e) => setEscolhida(e.target.value ? Number(e.target.value) : null)}
          aria-invalid={erros.parte ? true : undefined}
        >
          <option value="">Escolha…</option>
          {opcoes.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome}
            </option>
          ))}
        </select>
        {erros.parte && <span className="erro-campo">{erros.parte}</span>}
        <span className="ajuda">Falta alguma? Cadastre em Cadastros → Partes da peça.</span>
      </div>
      <div className="campo">
        <label htmlFor="parte-quantidade">Quantidade por unidade</label>
        <input
          id="parte-quantidade"
          inputMode="numeric"
          value={qtd}
          onChange={(e) => setQtd(e.target.value.replace(/\D/g, ""))}
          aria-invalid={erros.quantidade ? true : undefined}
        />
        {erros.quantidade && <span className="erro-campo">{erros.quantidade}</span>}
      </div>
      {parte && (
        <button
          type="button"
          className="botao-link perigo tirar"
          disabled={excluir.isPending}
          onClick={() => excluir.mutate(parte.id, { onSuccess: aoFechar })}
        >
          Tirar {parte.parte_nome} da ficha
        </button>
      )}
    </JanelaFormulario>
  );
}
