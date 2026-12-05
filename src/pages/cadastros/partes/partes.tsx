import { errosDosCampos, mensagemDeErro } from "@/shared";
import { Pencil, Plus } from "lucide-react";
import { useState } from "react";

import { usePermissao } from "@/auth/use_permissao";
import { Interruptor } from "@/components/interruptor/interruptor";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import { useAlterarStatusParte, usePartes, useSalvarParte, type DadosParte, type Parte } from "./partes_api";

import "./partes.css";

const VAZIO: DadosParte = { nome: "", descricao: "" };

/** Cadastros → Partes da peça: frente, costas, manga... Usadas depois na ficha técnica. */
export function Partes() {
  const pode = usePermissao("cadastros");
  const { data: partes, isPending, error } = usePartes();
  const alterarStatus = useAlterarStatusParte();
  // undefined = janela fechada; null = nova parte; Parte = editando.
  const [editando, setEditando] = useState<Parte | null | undefined>(undefined);

  return (
    <div className="pagina-partes">
      <div className="topo">
        <p>
          Partes que compõem as peças. Na tela de cada <strong>referência</strong> você escolhe quais partes
          ela tem e quantas de cada (ex.: MANGA × 2).
        </p>
        {pode("criar") && (
          <button className="botao botao-primario" onClick={() => setEditando(null)}>
            <Plus size={16} />
            Nova parte
          </button>
        )}
      </div>

      {(error || alterarStatus.error) && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error ?? alterarStatus.error, "Não foi possível carregar as partes.")}
        </div>
      )}

      <div className="cartao tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>Parte</th>
              <th>Status</th>
              <th className="acoes" aria-label="Ações" />
            </tr>
          </thead>
          <tbody>
            {isPending && (
              <tr>
                <td className="vazio" colSpan={3}>
                  Carregando…
                </td>
              </tr>
            )}
            {partes?.length === 0 && (
              <tr>
                <td className="vazio" colSpan={3}>
                  Nenhuma parte cadastrada ainda.
                </td>
              </tr>
            )}
            {partes?.map((p) => (
              <tr key={p.id} className={p.ativo ? "" : "inativo"}>
                <td>
                  <span className="nome">{p.nome}</span>
                  {p.descricao && <small className="descricao">{p.descricao}</small>}
                </td>
                <td>
                  <Interruptor
                    ligado={p.ativo}
                    rotulo={p.ativo ? "Ativa" : "Inativa"}
                    descricao={`${p.nome}: parte ativa`}
                    desabilitado={!pode("editar") || alterarStatus.isPending}
                    aoAlternar={(ativo) => alterarStatus.mutate({ id: p.id, ativo })}
                  />
                </td>
                <td className="acoes">
                  {pode("editar") && (
                    <button className="botao botao-secundario botao-pequeno" onClick={() => setEditando(p)}>
                      <Pencil size={14} />
                      Editar
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editando !== undefined && (
        <FormularioParte
          key={editando?.id ?? "nova"}
          parte={editando ?? undefined}
          aoFechar={() => setEditando(undefined)}
        />
      )}
    </div>
  );
}

function FormularioParte({ parte, aoFechar }: { parte?: Parte; aoFechar: () => void }) {
  const [dados, setDados] = useState<DadosParte>(() =>
    parte ? { nome: parte.nome, descricao: parte.descricao } : VAZIO,
  );
  const salvar = useSalvarParte(parte?.id);
  const erros = errosDosCampos(salvar.error);
  const erroGeral = salvar.error && Object.keys(erros).length === 0 ? mensagemDeErro(salvar.error) : null;

  return (
    <JanelaFormulario
      aberta
      titulo={parte ? `Editar ${parte.nome}` : "Nova parte"}
      textoSalvar={parte ? "Salvar" : "Criar parte"}
      processando={salvar.isPending}
      erro={erroGeral}
      aoSalvar={() => salvar.mutate(dados, { onSuccess: aoFechar })}
      aoFechar={aoFechar}
    >
      <div className="campo">
        <label htmlFor="parte-nome">Nome</label>
        <input
          id="parte-nome"
          maxLength={60}
          value={dados.nome}
          placeholder="Ex.: MANGA"
          onChange={(e) => setDados((atual) => ({ ...atual, nome: e.target.value.toUpperCase() }))}
          aria-invalid={erros.nome ? true : undefined}
        />
        {erros.nome && <span className="erro-campo">{erros.nome}</span>}
      </div>
      <div className="campo">
        <label htmlFor="parte-descricao">
          Descrição <span className="opcional">(opcional)</span>
        </label>
        <input
          id="parte-descricao"
          maxLength={200}
          value={dados.descricao}
          onChange={(e) => setDados((atual) => ({ ...atual, descricao: e.target.value }))}
        />
        {erros.descricao && <span className="erro-campo">{erros.descricao}</span>}
      </div>
    </JanelaFormulario>
  );
}
