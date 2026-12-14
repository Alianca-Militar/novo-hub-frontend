import { errosDosCampos, mensagemDeErro } from "@/shared";
import { ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { usePermissao } from "@/auth/use_permissao";
import { Confirmacao } from "@/components/confirmacao/confirmacao";
import { Interruptor } from "@/components/interruptor/interruptor";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import {
  useExcluirItem,
  useSalvarItem,
  useTabela,
  type DadosItem,
  type ItemTabela,
  type Tabela,
} from "./tabelas_api";

import "./tabelas.css";

/**
 * Cadastros → Tabelas auxiliares: as listas dos dropdowns da referência (grupo, categoria/subcategoria,
 * tipo de corporação/corporação). Item em uso não se exclui: desativa (some do dropdown, as referências
 * que já usam continuam com ele).
 */
export function TabelasAuxiliares() {
  return (
    <div className="pagina-tabelas">
      <p className="topo">
        As listas que aparecem nos campos da <strong>referência</strong>. Só dá para escolher na referência o
        que está cadastrado e ativo aqui. Item que já é usado não pode ser excluído: desative (ele some da
        lista, e as referências que já usam continuam com ele).
      </p>

      <section className="cartao bloco-tabela">
        <h2>Grupos</h2>
        <ListaTabela tabela="grupos" titulo="Grupo" novo="Novo grupo" exemplo="UNIFORMES" />
      </section>

      <Hierarquia
        titulo="Categorias e subcategorias"
        pai={{ tabela: "categorias", titulo: "Categoria", novo: "Nova categoria", exemplo: "VESTUÁRIO" }}
        filho={{
          tabela: "subcategorias",
          titulo: "Subcategoria",
          novo: "Nova subcategoria",
          exemplo: "JAQUETAS",
          campo: "categoria",
        }}
      />

      <Hierarquia
        titulo="Corporações"
        pai={{
          tabela: "tipos-corporacao",
          titulo: "Tipo de corporação",
          novo: "Novo tipo",
          exemplo: "POLÍCIA MILITAR",
        }}
        filho={{
          tabela: "corporacoes",
          titulo: "Corporação",
          novo: "Nova corporação",
          exemplo: "PMMG",
          campo: "tipo",
        }}
      />
    </div>
  );
}

interface DefTabela {
  tabela: Tabela;
  titulo: string;
  /** Texto do botão de criar ("Novo grupo", "Nova categoria"). */
  novo: string;
  exemplo: string;
}

/** Pai e filho lado a lado: clica no pai (categoria, tipo) e vê os filhos dele. */
function Hierarquia({
  titulo,
  pai,
  filho,
}: {
  titulo: string;
  pai: DefTabela;
  filho: DefTabela & { campo: "categoria" | "tipo" };
}) {
  const { data: pais } = useTabela(pai.tabela);
  const [escolhido, setEscolhido] = useState<number | null>(null);
  const atual = pais?.find((p) => p.id === escolhido) ?? pais?.[0];

  return (
    <section className="cartao bloco-tabela">
      <h2>{titulo}</h2>
      <div className="hierarquia">
        <div>
          <h3>{pai.titulo}</h3>
          <ListaTabela {...pai} selecionado={atual?.id} aoSelecionar={setEscolhido} />
        </div>
        <div>
          <h3>
            {filho.titulo}
            {atual && <span> · de {atual.nome}</span>}
          </h3>
          {atual ? (
            <ListaTabela {...filho} pai={{ campo: filho.campo, id: atual.id }} />
          ) : (
            <p className="vazio">Cadastre {pai.titulo.toLowerCase()} primeiro.</p>
          )}
        </div>
      </div>
    </section>
  );
}

function ListaTabela({
  tabela,
  titulo,
  novo,
  exemplo,
  pai,
  selecionado,
  aoSelecionar,
}: DefTabela & {
  pai?: { campo: "categoria" | "tipo"; id: number };
  selecionado?: number;
  aoSelecionar?: (id: number) => void;
}) {
  const pode = usePermissao("cadastros");
  const { data, isPending, error } = useTabela(tabela);
  const salvar = useSalvarItem(tabela);
  const excluir = useExcluirItem(tabela);
  // undefined = janela fechada; null = novo; ItemTabela = renomeando.
  const [editando, setEditando] = useState<ItemTabela | null | undefined>(undefined);
  const [excluindo, setExcluindo] = useState<ItemTabela | null>(null);
  const itens = pai ? data?.filter((i) => i[pai.campo] === pai.id) : data;
  const erro = error ?? salvar.error;

  return (
    <div className="lista-tabela">
      {erro && !editando && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(erro, "Não foi possível carregar.")}
        </div>
      )}
      <ul>
        {isPending && <li className="vazio">Carregando…</li>}
        {itens?.length === 0 && <li className="vazio">Nada cadastrado.</li>}
        {itens?.map((item) => (
          <li
            key={item.id}
            className={`${item.ativo ? "" : "inativo"}${item.id === selecionado ? " selecionado" : ""}`}
          >
            {aoSelecionar ? (
              <button type="button" className="nome selecionavel" onClick={() => aoSelecionar(item.id)}>
                {item.nome}
                <ChevronRight size={14} aria-hidden />
              </button>
            ) : (
              <span className="nome">{item.nome}</span>
            )}
            <small className="usos">
              {item.referencias === 0
                ? "sem uso"
                : `${item.referencias} ${item.referencias === 1 ? "referência" : "referências"}`}
            </small>
            <Interruptor
              ligado={item.ativo}
              rotulo={item.ativo ? "Ativo" : "Inativo"}
              descricao={`${item.nome}: ativo`}
              desabilitado={!pode("editar") || salvar.isPending}
              aoAlternar={(ativo) => salvar.mutate({ id: item.id, dados: { ativo } })}
            />
            <span className="acoes">
              {pode("editar") && (
                <button
                  className="botao-link"
                  onClick={() => {
                    salvar.reset();
                    setEditando(item);
                  }}
                  aria-label={`Renomear ${item.nome}`}
                >
                  <Pencil size={14} />
                </button>
              )}
              {pode("excluir") && item.referencias === 0 && (
                <button
                  className="botao-link perigo"
                  onClick={() => setExcluindo(item)}
                  aria-label={`Excluir ${item.nome}`}
                >
                  <Trash2 size={14} />
                </button>
              )}
            </span>
          </li>
        ))}
      </ul>
      {pode("criar") && (
        <button
          className="botao botao-secundario botao-pequeno"
          onClick={() => {
            salvar.reset();
            setEditando(null);
          }}
        >
          <Plus size={14} />
          {novo}
        </button>
      )}

      {editando !== undefined && (
        <JanelaNome
          titulo={editando ? `Renomear ${editando.nome}` : novo}
          inicial={editando?.nome ?? ""}
          exemplo={exemplo}
          aviso={
            editando && editando.referencias > 0
              ? `O nome muda também nas ${editando.referencias} referências que usam.`
              : undefined
          }
          salvando={salvar.isPending}
          erro={salvar.error}
          aoFechar={() => setEditando(undefined)}
          aoSalvar={(nome) => {
            const dados: DadosItem = { nome };
            if (!editando && pai) dados[pai.campo] = pai.id;
            salvar.mutate({ id: editando?.id, dados }, { onSuccess: () => setEditando(undefined) });
          }}
        />
      )}

      <Confirmacao
        aberta={excluindo !== null}
        titulo={`Excluir ${titulo.toLowerCase()}?`}
        textoConfirmar="Excluir"
        tipo="perigo"
        processando={excluir.isPending}
        erro={excluir.error ? mensagemDeErro(excluir.error) : null}
        aoConfirmar={() => excluindo && excluir.mutate(excluindo.id, { onSuccess: () => setExcluindo(null) })}
        aoCancelar={() => {
          excluir.reset();
          setExcluindo(null);
        }}
      >
        {excluindo && (
          <p>
            {excluindo.nome} sai da lista
            {tabela === "categorias" ? ", com as subcategorias" : ""}
            {tabela === "tipos-corporacao" ? ", com as corporações" : ""}. Nenhuma referência usa.
          </p>
        )}
      </Confirmacao>
    </div>
  );
}

function JanelaNome({
  titulo,
  inicial,
  exemplo,
  aviso,
  salvando,
  erro,
  aoFechar,
  aoSalvar,
}: {
  titulo: string;
  inicial: string;
  exemplo: string;
  aviso?: string;
  salvando: boolean;
  erro: unknown;
  aoFechar: () => void;
  aoSalvar: (nome: string) => void;
}) {
  const [nome, setNome] = useState(inicial);
  const erros = errosDosCampos(erro);
  const erroGeral = erro && Object.keys(erros).length === 0 ? mensagemDeErro(erro) : null;

  return (
    <JanelaFormulario
      aberta
      titulo={titulo}
      textoSalvar="Salvar"
      processando={salvando}
      erro={erroGeral}
      aoSalvar={() => aoSalvar(nome)}
      aoFechar={aoFechar}
    >
      <div className="campo">
        <label htmlFor="tabela-nome">Nome</label>
        <input
          id="tabela-nome"
          maxLength={60}
          value={nome}
          placeholder={`Ex.: ${exemplo}`}
          onChange={(e) => setNome(e.target.value.toUpperCase())}
          aria-invalid={erros.nome ? true : undefined}
        />
        {erros.nome && <span className="erro-campo">{erros.nome}</span>}
        {aviso && <span className="ajuda">{aviso}</span>}
      </div>
    </JanelaFormulario>
  );
}
