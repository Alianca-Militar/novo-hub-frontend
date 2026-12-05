import { errosDosCampos, mensagemDeErro } from "@/shared";
import { Pencil, Plus } from "lucide-react";
import { useState } from "react";

import { usePermissao } from "@/auth/use_permissao";
import { Interruptor } from "@/components/interruptor/interruptor";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";
import { useSetores } from "@/pages/cadastros/setores/setores_api";

import {
  useAlterarStatusEstacao,
  useEstacoes,
  useSalvarEstacao,
  type DadosEstacao,
  type Estacao,
} from "./estacoes_api";

import "./estacoes.css";

/** Cadastros → Estações de leitura: os pontos de bipagem de cada setor, escolhidos no coletor. */
export function Estacoes() {
  const pode = usePermissao("cadastros");
  const { data: estacoes, isPending, error } = useEstacoes();
  const { data: setores } = useSetores();
  const alterarStatus = useAlterarStatusEstacao();
  const [setor, setSetor] = useState("");
  // undefined = janela fechada; null = nova estação; Estacao = editando.
  const [editando, setEditando] = useState<Estacao | null | undefined>(undefined);

  const visiveis = estacoes?.filter((e) => !setor || e.setor === Number(setor));

  return (
    <div className="pagina-estacoes">
      <div className="topo">
        <p>
          Pontos de bipagem (coletor, tablet ou PC com leitor) de cada setor. Ao entrar no coletor, o operador
          escolhe o setor e a estação onde está. Os setores de cada pessoa são marcados no cadastro do
          usuário.
        </p>
        {pode("criar") && (
          <button className="botao botao-primario" onClick={() => setEditando(null)}>
            <Plus size={16} />
            Nova estação
          </button>
        )}
      </div>

      <div className="filtros">
        <select aria-label="Filtrar por setor" value={setor} onChange={(e) => setSetor(e.target.value)}>
          <option value="">Todos os setores</option>
          {setores?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nome}
            </option>
          ))}
        </select>
      </div>

      {(error || alterarStatus.error) && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error ?? alterarStatus.error, "Não foi possível carregar as estações.")}
        </div>
      )}

      <div className="cartao tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>Estação</th>
              <th>Setor</th>
              <th>Status</th>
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
            {visiveis?.length === 0 && (
              <tr>
                <td className="vazio" colSpan={4}>
                  {setor ? "Nenhuma estação neste setor." : "Nenhuma estação cadastrada ainda."}
                </td>
              </tr>
            )}
            {visiveis?.map((e) => (
              <tr key={e.id} className={e.ativo ? "" : "inativo"}>
                <td>
                  <span className="nome">{e.nome}</span>
                  {e.descricao && <small className="descricao">{e.descricao}</small>}
                </td>
                <td>{e.setor_nome}</td>
                <td>
                  <Interruptor
                    ligado={e.ativo}
                    rotulo={e.ativo ? "Ativa" : "Inativa"}
                    descricao={`${e.nome}: estação ativa`}
                    desabilitado={!pode("editar") || alterarStatus.isPending}
                    aoAlternar={(ativo) => alterarStatus.mutate({ id: e.id, ativo })}
                  />
                </td>
                <td className="acoes">
                  {pode("editar") && (
                    <button className="botao botao-secundario botao-pequeno" onClick={() => setEditando(e)}>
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
        <FormularioEstacao
          key={editando?.id ?? "nova"}
          estacao={editando ?? undefined}
          setorInicial={setor ? Number(setor) : null}
          aoFechar={() => setEditando(undefined)}
        />
      )}
    </div>
  );
}

function FormularioEstacao({
  estacao,
  setorInicial,
  aoFechar,
}: {
  estacao?: Estacao;
  setorInicial: number | null;
  aoFechar: () => void;
}) {
  const [dados, setDados] = useState<DadosEstacao>(() =>
    estacao
      ? { nome: estacao.nome, setor: estacao.setor, descricao: estacao.descricao }
      : { nome: "", setor: setorInicial, descricao: "" },
  );
  const { data: setores } = useSetores();
  const salvar = useSalvarEstacao(estacao?.id);
  const erros = errosDosCampos(salvar.error);
  const erroGeral = salvar.error && Object.keys(erros).length === 0 ? mensagemDeErro(salvar.error) : null;
  // Setor inativo só aparece se for o atual da estação.
  const opcoesSetor = setores?.filter((s) => s.ativo || s.id === estacao?.setor) ?? [];

  function mudar<C extends keyof DadosEstacao>(campo: C, valor: DadosEstacao[C]) {
    setDados((atual) => ({ ...atual, [campo]: valor }));
  }

  return (
    <JanelaFormulario
      aberta
      titulo={estacao ? `Editar ${estacao.nome}` : "Nova estação"}
      textoSalvar={estacao ? "Salvar" : "Criar estação"}
      processando={salvar.isPending}
      erro={erroGeral}
      aoSalvar={() => salvar.mutate(dados, { onSuccess: aoFechar })}
      aoFechar={aoFechar}
    >
      <div className="campo">
        <label htmlFor="estacao-nome">Nome</label>
        <input
          id="estacao-nome"
          maxLength={60}
          value={dados.nome}
          placeholder="Ex.: CORTE MESA 1"
          onChange={(e) => mudar("nome", e.target.value.toUpperCase())}
          aria-invalid={erros.nome ? true : undefined}
        />
        {erros.nome && <span className="erro-campo">{erros.nome}</span>}
      </div>
      <div className="campo">
        <label htmlFor="estacao-setor">Setor</label>
        <select
          id="estacao-setor"
          value={dados.setor ?? ""}
          onChange={(e) => mudar("setor", e.target.value ? Number(e.target.value) : null)}
          aria-invalid={erros.setor ? true : undefined}
        >
          <option value="">Escolha o setor</option>
          {opcoesSetor.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nome}
              {s.ativo ? "" : " (inativo)"}
            </option>
          ))}
        </select>
        {erros.setor && <span className="erro-campo">{erros.setor}</span>}
      </div>
      <div className="campo">
        <label htmlFor="estacao-descricao">
          Descrição <span className="opcional">(opcional)</span>
        </label>
        <input
          id="estacao-descricao"
          maxLength={200}
          value={dados.descricao}
          placeholder="Ex.: coletor Zebra perto da mesa de corte"
          onChange={(e) => mudar("descricao", e.target.value)}
        />
        {erros.descricao && <span className="erro-campo">{erros.descricao}</span>}
      </div>
    </JanelaFormulario>
  );
}
