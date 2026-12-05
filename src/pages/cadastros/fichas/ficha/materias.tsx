import { errosDosCampos, mensagemDeErro } from "@/shared";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useDeferredValue, useState } from "react";

import { Busca } from "@/components/busca/busca";
import { Confirmacao } from "@/components/confirmacao/confirmacao";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import { useMateriasPrimas } from "../../materias_primas/materias_primas_api";
import { paraDecimal, quantidade, reais, useConsumos, type Consumo, type Ficha } from "../fichas_api";

/** Consumo de matérias-primas: item do SAP, unidade e preço da última compra vêm de lá; aqui só a quantidade. */
export function SecaoMateriasPrimas({ ficha, podeEditar }: { ficha: Ficha; podeEditar: boolean }) {
  const { excluir } = useConsumos(ficha.id);
  // undefined = janela fechada; null = incluir; Consumo = alterar.
  const [editando, setEditando] = useState<Consumo | null | undefined>(undefined);
  const [removendo, setRemovendo] = useState<Consumo | null>(null);
  const veCustos = ficha.ve_custos;
  const colunas = 4 + (veCustos ? 2 : 0) + (podeEditar ? 1 : 0);

  return (
    <section className="cartao bloco">
      <div className="titulo-bloco">
        <h2>
          Consumo de matérias-primas <span>· {ficha.consumos.length}</span>
        </h2>
        {podeEditar && (
          <button className="botao botao-secundario botao-pequeno" onClick={() => setEditando(null)}>
            <Plus size={14} />
            Incluir
          </button>
        )}
      </div>
      <div className="tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>Código</th>
              <th>Matéria-prima</th>
              <th>Unidade</th>
              <th className="numero">Quantidade</th>
              {veCustos && <th className="numero">Preço unitário</th>}
              {veCustos && <th className="numero">Total</th>}
              {podeEditar && <th className="acoes" aria-label="Ações" />}
            </tr>
          </thead>
          <tbody>
            {ficha.consumos.length === 0 && (
              <tr>
                <td className="vazio" colSpan={colunas}>
                  Nenhuma matéria-prima incluída.
                </td>
              </tr>
            )}
            {ficha.consumos.map((c) => (
              <tr key={c.id}>
                <td>
                  <code>{c.codigo}</code>
                </td>
                <td>{c.descricao}</td>
                <td>{c.unidade || "—"}</td>
                <td className="numero">{quantidade(c.quantidade)}</td>
                {veCustos && (
                  <td className="numero">
                    {c.preco_compra === null ? (
                      <span className="falta">Sem preço</span>
                    ) : (
                      reais(c.preco_compra)
                    )}
                  </td>
                )}
                {veCustos && <td className="numero">{reais(c.total ?? "0")}</td>}
                {podeEditar && (
                  <td className="acoes">
                    <button
                      className="botao-link"
                      aria-label={`Alterar ${c.codigo}`}
                      onClick={() => setEditando(c)}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      className="botao-link perigo"
                      aria-label={`Tirar ${c.codigo}`}
                      onClick={() => setRemovendo(c)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
          {veCustos && ficha.consumos.length > 0 && (
            <tfoot>
              <tr>
                <td colSpan={5}>Total de matérias-primas</td>
                <td className="numero">{reais(ficha.totais.materias_primas)}</td>
                {podeEditar && <td />}
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {editando !== undefined && (
        <JanelaConsumo
          key={editando?.id ?? "novo"}
          ficha={ficha}
          consumo={editando ?? undefined}
          aoFechar={() => setEditando(undefined)}
        />
      )}
      <Confirmacao
        aberta={removendo !== null}
        titulo="Tirar matéria-prima"
        textoConfirmar="Tirar"
        tipo="perigo"
        processando={excluir.isPending}
        erro={excluir.error ? mensagemDeErro(excluir.error) : null}
        aoCancelar={() => setRemovendo(null)}
        aoConfirmar={() => removendo && excluir.mutate(removendo.id, { onSuccess: () => setRemovendo(null) })}
      >
        <p>
          Tirar {removendo?.codigo} · {removendo?.descricao} desta ficha?
        </p>
      </Confirmacao>
    </section>
  );
}

function JanelaConsumo({
  ficha,
  consumo,
  aoFechar,
}: {
  ficha: Ficha;
  consumo?: Consumo;
  aoFechar: () => void;
}) {
  const { salvar } = useConsumos(ficha.id);
  const [busca, setBusca] = useState("");
  const buscaAdiada = useDeferredValue(busca);
  const { data: pagina, isFetching } = useMateriasPrimas({
    busca: buscaAdiada,
    grupo_sap: "",
    status: "ativos",
    pagina: 1,
  });
  const [escolhida, setEscolhida] = useState<{ id: number; rotulo: string; unidade: string } | null>(
    consumo
      ? {
          id: consumo.materia_prima,
          rotulo: `${consumo.codigo} · ${consumo.descricao}`,
          unidade: consumo.unidade,
        }
      : null,
  );
  const [qtd, setQtd] = useState(consumo ? quantidade(consumo.quantidade) : "");
  const [faltando, setFaltando] = useState<string | null>(null);
  const erros = errosDosCampos(salvar.error);
  const naFicha = new Set(ficha.consumos.map((c) => c.materia_prima));
  const erroGeral =
    faltando ?? (salvar.error && Object.keys(erros).length === 0 ? mensagemDeErro(salvar.error) : null);

  function enviar() {
    if (!escolhida) return setFaltando("Escolha a matéria-prima.");
    if (!paraDecimal(qtd)) return setFaltando("Informe a quantidade.");
    setFaltando(null);
    salvar.mutate(
      { id: consumo?.id, dados: { materia_prima: escolhida.id, quantidade: paraDecimal(qtd) } },
      { onSuccess: aoFechar },
    );
  }

  return (
    <JanelaFormulario
      aberta
      titulo={consumo ? `Alterar ${consumo.codigo}` : "Incluir matéria-prima"}
      textoSalvar={consumo ? "Salvar" : "Incluir"}
      processando={salvar.isPending}
      erro={erroGeral}
      aoSalvar={enviar}
      aoFechar={aoFechar}
    >
      {!consumo && (
        <>
          <Busca valor={busca} aoMudar={setBusca} placeholder="Buscar por código, descrição ou fornecedor" />
          <div className={`lista-escolha${isFetching ? " atualizando" : ""}`} role="radiogroup">
            {pagina?.results.length === 0 && <p className="vazio">Nenhuma matéria-prima encontrada.</p>}
            {pagina?.results.map((m) => (
              <label
                key={m.id}
                className={`${escolhida?.id === m.id ? "escolhida" : ""}${naFicha.has(m.id) ? " desabilitada" : ""}`}
              >
                <input
                  type="radio"
                  name="materia-prima"
                  disabled={naFicha.has(m.id)}
                  checked={escolhida?.id === m.id}
                  onChange={() =>
                    setEscolhida({ id: m.id, rotulo: `${m.codigo} · ${m.descricao}`, unidade: m.unidade })
                  }
                />
                <code>{m.codigo}</code>
                <span>{m.descricao}</span>
                <small>
                  {naFicha.has(m.id)
                    ? "já na ficha"
                    : !ficha.ve_custos
                      ? ""
                      : m.preco_compra === null
                        ? "sem preço"
                        : reais(m.preco_compra)}
                </small>
              </label>
            ))}
          </div>
          {erros.materia_prima && <span className="erro-campo">{erros.materia_prima}</span>}
        </>
      )}
      {escolhida && <p className="escolha-atual">{escolhida.rotulo}</p>}
      <div className="campo">
        <label htmlFor="consumo-quantidade">
          Quantidade por unidade do produto{escolhida?.unidade ? ` (${escolhida.unidade})` : ""}
        </label>
        <input
          id="consumo-quantidade"
          inputMode="decimal"
          value={qtd}
          placeholder="Ex.: 1,5"
          onChange={(e) => setQtd(e.target.value.replace(/[^\d,.]/g, ""))}
          aria-invalid={erros.quantidade ? true : undefined}
        />
        {erros.quantidade && <span className="erro-campo">{erros.quantidade}</span>}
      </div>
    </JanelaFormulario>
  );
}
