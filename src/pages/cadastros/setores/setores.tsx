import { errosDosCampos, mensagemDeErro } from "@/shared";
import { ArrowDown, ArrowUp, Pencil, Plus } from "lucide-react";
import { useState } from "react";

import { usePermissao } from "@/auth/use_permissao";
import { Interruptor } from "@/components/interruptor/interruptor";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";
import { paraCodigo } from "@/utils/formatar";

import {
  useAlterarStatusSetor,
  useReordenarSetores,
  useSalvarSetor,
  useSetores,
  type DadosSetor,
  type Setor,
} from "./setores_api";

import "./setores.css";

const VAZIO: DadosSetor = { nome: "", codigo: "", tipo: "producao", descricao: "" };

/** Cadastros → Setores: setores da fábrica na ordem do fluxo da produção. */
export function Setores() {
  const pode = usePermissao("cadastros");
  const { data: setores, isPending, error } = useSetores();
  const reordenar = useReordenarSetores();
  const alterarStatus = useAlterarStatusSetor();
  // undefined = janela fechada; null = novo setor; Setor = editando.
  const [editando, setEditando] = useState<Setor | null | undefined>(undefined);

  function mover(indice: number, direcao: -1 | 1) {
    if (!setores) return;
    const ids = setores.map((s) => s.id);
    [ids[indice], ids[indice + direcao]] = [ids[indice + direcao], ids[indice]];
    reordenar.mutate(ids);
  }

  const erroAcao = reordenar.error ?? alterarStatus.error;

  return (
    <div className="pagina-setores">
      <div className="topo">
        <p>
          Setores da fábrica na <strong>ordem do fluxo</strong> da produção. Estações de leitura e TVs ficam
          vinculadas a um setor.
        </p>
        {pode("criar") && (
          <button className="botao botao-primario" onClick={() => setEditando(null)}>
            <Plus size={16} />
            Novo setor
          </button>
        )}
      </div>

      {(error || erroAcao) && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error ?? erroAcao, "Não foi possível carregar os setores.")}
        </div>
      )}

      <div className="cartao tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th className="ordem">Fluxo</th>
              <th>Setor</th>
              <th>Código</th>
              <th>Tipo</th>
              <th>Status</th>
              <th className="acoes" aria-label="Ações" />
            </tr>
          </thead>
          <tbody>
            {isPending && (
              <tr>
                <td className="vazio" colSpan={6}>
                  Carregando…
                </td>
              </tr>
            )}
            {setores?.map((s, i) => (
              <tr key={s.id} className={s.ativo ? "" : "inativo"}>
                <td className="ordem">
                  <div className="celula-ordem">
                    <span className="numero">{i + 1}</span>
                    {pode("editar") && (
                      <span className="setas">
                        <button
                          type="button"
                          aria-label={`Subir ${s.nome}`}
                          disabled={i === 0 || reordenar.isPending}
                          onClick={() => mover(i, -1)}
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Descer ${s.nome}`}
                          disabled={i === setores.length - 1 || reordenar.isPending}
                          onClick={() => mover(i, 1)}
                        >
                          <ArrowDown size={14} />
                        </button>
                      </span>
                    )}
                  </div>
                </td>
                <td>
                  <span className="nome">{s.nome}</span>
                  {s.descricao && <small className="descricao">{s.descricao}</small>}
                </td>
                <td>
                  <code>{s.codigo}</code>
                </td>
                <td>
                  <span className={`etiqueta ${s.tipo === "estoque" ? "neutra" : ""}`}>{s.tipo_rotulo}</span>
                </td>
                <td>
                  <Interruptor
                    ligado={s.ativo}
                    rotulo={s.ativo ? "Ativo" : "Inativo"}
                    descricao={`${s.nome}: setor ativo`}
                    desabilitado={!pode("editar") || alterarStatus.isPending}
                    aoAlternar={(ativo) => alterarStatus.mutate({ id: s.id, ativo })}
                  />
                </td>
                <td className="acoes">
                  {pode("editar") && (
                    <button className="botao botao-secundario botao-pequeno" onClick={() => setEditando(s)}>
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
        <FormularioSetor
          key={editando?.id ?? "novo"}
          setor={editando ?? undefined}
          aoFechar={() => setEditando(undefined)}
        />
      )}
    </div>
  );
}

function FormularioSetor({ setor, aoFechar }: { setor?: Setor; aoFechar: () => void }) {
  const editando = setor !== undefined;
  const [dados, setDados] = useState<DadosSetor>(() =>
    setor ? { nome: setor.nome, codigo: setor.codigo, tipo: setor.tipo, descricao: setor.descricao } : VAZIO,
  );
  // No cadastro, o código acompanha o nome até ser editado na mão.
  const [codigoManual, setCodigoManual] = useState(editando);
  const salvar = useSalvarSetor(setor?.id);
  const erros = errosDosCampos(salvar.error);
  const erroGeral = salvar.error && Object.keys(erros).length === 0 ? mensagemDeErro(salvar.error) : null;

  function alterarNome(nome: string) {
    setDados((atual) => ({ ...atual, nome, codigo: codigoManual ? atual.codigo : paraCodigo(nome) }));
  }

  function erroCampo(campo: string) {
    return erros[campo] ? <span className="erro-campo">{erros[campo]}</span> : null;
  }

  return (
    <JanelaFormulario
      aberta
      titulo={editando ? `Editar ${setor.nome}` : "Novo setor"}
      textoSalvar={editando ? "Salvar" : "Criar setor"}
      processando={salvar.isPending}
      erro={erroGeral}
      aoSalvar={() => salvar.mutate(dados, { onSuccess: aoFechar })}
      aoFechar={aoFechar}
    >
      <div className="campo">
        <label htmlFor="setor-nome">Nome</label>
        <input
          id="setor-nome"
          maxLength={60}
          value={dados.nome}
          onChange={(e) => alterarNome(e.target.value)}
          aria-invalid={erros.nome ? true : undefined}
        />
        {erroCampo("nome")}
      </div>
      <div className="campo">
        <label htmlFor="setor-codigo">Código</label>
        <input
          id="setor-codigo"
          maxLength={30}
          spellCheck={false}
          value={dados.codigo}
          disabled={editando}
          onChange={(e) => {
            setCodigoManual(true);
            setDados((atual) => ({ ...atual, codigo: paraCodigo(e.target.value) }));
          }}
          aria-invalid={erros.codigo ? true : undefined}
        />
        <span className="ajuda">
          {editando
            ? "O código é usado pelo sistema (estações, TVs, bipagens) e não muda."
            : "Identificador fixo usado pelo sistema. Não dá para mudar depois."}
        </span>
        {erroCampo("codigo")}
      </div>
      <div className="campo">
        <label htmlFor="setor-tipo">Tipo</label>
        <select
          id="setor-tipo"
          value={dados.tipo}
          onChange={(e) => setDados((atual) => ({ ...atual, tipo: e.target.value as DadosSetor["tipo"] }))}
        >
          <option value="producao">Produção</option>
          <option value="estoque">Estoque</option>
        </select>
      </div>
      <div className="campo">
        <label htmlFor="setor-descricao">
          Descrição <span className="opcional">(opcional)</span>
        </label>
        <input
          id="setor-descricao"
          maxLength={200}
          value={dados.descricao}
          onChange={(e) => setDados((atual) => ({ ...atual, descricao: e.target.value }))}
        />
        {erroCampo("descricao")}
      </div>
    </JanelaFormulario>
  );
}
