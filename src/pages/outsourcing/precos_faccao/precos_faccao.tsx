import { errosDosCampos, mensagemDeErro } from "@/shared";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { usePermissao } from "@/auth/use_permissao";
import { Confirmacao } from "@/components/confirmacao/confirmacao";

import {
  useExcluirPrecoFaccao,
  usePrecosFaccao,
  useSalvarPrecoFaccao,
  type PrecoFaccao,
} from "./precos_faccao_api";

import "./precos_faccao.css";

function reais(valor: string): string {
  return Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** "12,5", "12.5" ou "1.250,00" → "12.50"/"1250.00"; vazio → null (preço não definido). */
function paraValor(texto: string): string | null {
  const bruto = texto.trim();
  const limpo = bruto.includes(",") ? bruto.replace(/\./g, "").replace(",", ".") : bruto;
  if (limpo === "") return null;
  const numero = Number(limpo);
  return Number.isNaN(numero) ? limpo : numero.toFixed(2);
}

/** Produção › Outsourcing › Tabela de preços: quanto se paga à facção por peça de cada tipo. */
export function PrecosFaccao() {
  const pode = usePermissao("outsourcing");
  const { data: precos, isPending, error } = usePrecosFaccao();
  const excluir = useExcluirPrecoFaccao();
  // undefined = formulário fechado; null = novo tipo; PrecoFaccao = editando.
  const [editando, setEditando] = useState<PrecoFaccao | null | undefined>(undefined);
  const [excluindo, setExcluindo] = useState<PrecoFaccao | null>(null);
  const semPreco = precos?.filter((p) => p.valor === null).length ?? 0;

  return (
    <div className="pagina-precos-faccao">
      <div className="topo">
        <p>
          Tabela global de preços por tipo de peça. Ao criar um envio, o sistema sugere o preço com base nesta
          tabela.
          {semPreco > 0 && (
            <>
              {" "}
              <strong>
                {semPreco} {semPreco === 1 ? "tipo ainda sem preço" : "tipos ainda sem preço"}.
              </strong>
            </>
          )}
        </p>
        {pode("criar") && editando === undefined && (
          <button className="botao botao-primario" onClick={() => setEditando(null)}>
            <Plus size={16} />
            Novo tipo de peça
          </button>
        )}
      </div>

      {editando !== undefined && (
        <FormularioPreco
          key={editando?.id ?? "novo"}
          preco={editando ?? undefined}
          aoFechar={() => setEditando(undefined)}
        />
      )}

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar a tabela de preços.")}
        </div>
      )}

      <div className="cartao tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>Tipo de peça</th>
              <th>Descrição</th>
              <th className="valor">Valor unitário</th>
              <th className="acoes" aria-label="Ações" />
            </tr>
          </thead>
          <tbody>
            {isPending && (
              <tr>
                <td className="vazio" colSpan={4}>
                  Carregando…
                </td>
              </tr>
            )}
            {precos?.length === 0 && (
              <tr>
                <td className="vazio" colSpan={4}>
                  Nenhum tipo de peça na tabela ainda.
                </td>
              </tr>
            )}
            {precos?.map((p) => (
              <tr key={p.id} className={editando?.id === p.id ? "editando" : ""}>
                <td className="tipo">{p.tipo_peca}</td>
                <td>{p.descricao || "—"}</td>
                <td className="valor">
                  {p.valor !== null ? (
                    reais(p.valor)
                  ) : pode("editar") ? (
                    <button className="botao-link definir" onClick={() => setEditando(p)}>
                      Definir preço
                    </button>
                  ) : (
                    <span className="falta">sem preço</span>
                  )}
                </td>
                <td className="acoes">
                  {pode("editar") && (
                    <button className="botao botao-secundario botao-pequeno" onClick={() => setEditando(p)}>
                      <Pencil size={14} />
                      Editar
                    </button>
                  )}
                  {pode("excluir") && (
                    <button
                      className="botao botao-secundario botao-pequeno perigo"
                      onClick={() => setExcluindo(p)}
                    >
                      <Trash2 size={14} />
                      Excluir
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Confirmacao
        aberta={excluindo !== null}
        titulo="Excluir tipo de peça"
        textoConfirmar="Excluir"
        tipo="perigo"
        processando={excluir.isPending}
        erro={excluir.error ? mensagemDeErro(excluir.error) : null}
        aoConfirmar={() =>
          excluindo &&
          excluir.mutate(excluindo.id, {
            onSuccess: () => {
              if (editando?.id === excluindo.id) setEditando(undefined);
              setExcluindo(null);
            },
          })
        }
        aoCancelar={() => {
          excluir.reset();
          setExcluindo(null);
        }}
      >
        Tirar <strong>{excluindo?.tipo_peca}</strong> da tabela de preços? Os envios já feitos não mudam.
      </Confirmacao>
    </div>
  );
}

function FormularioPreco({ preco, aoFechar }: { preco?: PrecoFaccao; aoFechar: () => void }) {
  const [tipo, setTipo] = useState(preco?.tipo_peca ?? "");
  const [valor, setValor] = useState(preco?.valor ? preco.valor.replace(".", ",") : "");
  const [descricao, setDescricao] = useState(preco?.descricao ?? "");
  const salvar = useSalvarPrecoFaccao(preco?.id);
  const erros = errosDosCampos(salvar.error);
  const erroGeral = salvar.error && Object.keys(erros).length === 0 ? mensagemDeErro(salvar.error) : null;

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    salvar.mutate({ tipo_peca: tipo, valor: paraValor(valor), descricao }, { onSuccess: aoFechar });
  }

  return (
    <form className="cartao formulario-preco" onSubmit={enviar}>
      <div className="titulo-formulario">
        <h2>{preco ? `Editar ${preco.tipo_peca}` : "Novo tipo de peça"}</h2>
        <button type="button" className="botao-link" onClick={aoFechar}>
          Cancelar
        </button>
      </div>

      {erroGeral && (
        <div className="alerta-erro" role="alert">
          {erroGeral}
        </div>
      )}

      <div className="campos">
        <div className="campo">
          <label htmlFor="preco-tipo">Tipo de peça</label>
          <input
            id="preco-tipo"
            maxLength={60}
            value={tipo}
            placeholder="Ex.: Saia"
            autoFocus={!preco}
            onChange={(e) => setTipo(e.target.value)}
            aria-invalid={erros.tipo_peca ? true : undefined}
          />
          {erros.tipo_peca && <span className="erro-campo">{erros.tipo_peca}</span>}
        </div>
        <div className="campo">
          <label htmlFor="preco-valor">Valor unitário (R$)</label>
          <input
            id="preco-valor"
            inputMode="decimal"
            value={valor}
            placeholder="0,00"
            autoFocus={!!preco}
            onChange={(e) => setValor(e.target.value.replace(/[^\d,.]/g, ""))}
            aria-invalid={erros.valor ? true : undefined}
          />
          {erros.valor && <span className="erro-campo">{erros.valor}</span>}
        </div>
        <div className="campo descricao">
          <label htmlFor="preco-descricao">
            Descrição <span className="opcional">(opcional)</span>
          </label>
          <input
            id="preco-descricao"
            maxLength={200}
            value={descricao}
            placeholder="Ex.: Saia / Saia-calça"
            onChange={(e) => setDescricao(e.target.value)}
          />
        </div>
        <button type="submit" className="botao botao-primario" disabled={salvar.isPending}>
          {salvar.isPending ? "Salvando…" : preco ? "Salvar" : "Adicionar"}
        </button>
      </div>
    </form>
  );
}
