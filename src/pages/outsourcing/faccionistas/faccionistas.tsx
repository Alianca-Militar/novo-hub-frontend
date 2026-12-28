import { errosDosCampos, mensagemDeErro } from "@/shared";
import { Plus } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Link, useNavigate } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { Busca } from "@/components/busca/busca";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import {
  formatarTelefone,
  useFaccionistas,
  useSalvarFaccionista,
  type DadosFaccionista,
  type Faccionista,
  type FiltrosFaccionistas,
} from "./faccionistas_api";

import "./faccionistas.css";

const VAZIO: DadosFaccionista = {
  nome: "",
  contato: "",
  telefone: "",
  email: "",
  endereco: "",
  observacoes: "",
};

/** Produção › Outsourcing › Faccionistas: facções que recebem envios para costurar. Clicar abre o faccionista. */
export function Faccionistas() {
  const pode = usePermissao("outsourcing");
  const navegar = useNavigate();
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState<FiltrosFaccionistas["status"]>("ativos");
  const buscaAdiada = useDeferredValue(busca);
  const {
    data: faccionistas,
    isPending,
    isFetching,
    error,
  } = useFaccionistas({ busca: buscaAdiada, status });
  const [criando, setCriando] = useState(false);

  return (
    <div className="pagina-faccionistas">
      <div className="topo">
        <p>Facções que recebem envios de peças para costurar. Clique em um faccionista para ver os envios.</p>
        {pode("criar") && (
          <button className="botao botao-primario" onClick={() => setCriando(true)}>
            <Plus size={16} />
            Novo faccionista
          </button>
        )}
      </div>

      <div className="filtros">
        <Busca valor={busca} aoMudar={setBusca} placeholder="Buscar por nome, contato, telefone ou e-mail" />
        <select
          aria-label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value as FiltrosFaccionistas["status"])}
        >
          <option value="ativos">Ativos</option>
          <option value="inativos">Inativos</option>
          <option value="">Todos</option>
        </select>
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar os faccionistas.")}
        </div>
      )}

      <div className={`cartao tabela-rolagem${isFetching ? " atualizando" : ""}`}>
        <table className="tabela">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Contato</th>
              <th>Telefone</th>
              <th>E-mail</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {isPending && (
              <tr>
                <td className="vazio" colSpan={5}>
                  Carregando…
                </td>
              </tr>
            )}
            {faccionistas?.length === 0 && (
              <tr>
                <td className="vazio" colSpan={5}>
                  {busca || status !== "ativos"
                    ? "Nenhum faccionista com esses filtros."
                    : "Nenhum faccionista cadastrado ainda."}
                </td>
              </tr>
            )}
            {faccionistas?.map((f) => (
              <tr key={f.id} className={f.ativo ? "" : "inativo"} onClick={() => navegar(String(f.id))}>
                <td>
                  <Link className="nome" to={String(f.id)} onClick={(e) => e.stopPropagation()}>
                    {f.nome}
                  </Link>
                </td>
                <td>{f.contato || "—"}</td>
                <td className="telefone">{f.telefone ? formatarTelefone(f.telefone) : "—"}</td>
                <td>{f.email || "—"}</td>
                <td>
                  <span className={`etiqueta ${f.ativo ? "sucesso" : "neutra"}`}>
                    {f.ativo ? "Ativo" : "Inativo"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {criando && (
        <FormularioFaccionista
          aoFechar={() => setCriando(false)}
          aoSalvar={(novo) => navegar(String(novo.id))}
        />
      )}
    </div>
  );
}

/** Janela de cadastro/edição do faccionista (usada também na página do faccionista). */
export function FormularioFaccionista({
  faccionista,
  aoFechar,
  aoSalvar,
}: {
  faccionista?: Faccionista;
  aoFechar: () => void;
  aoSalvar?: (salvo: Faccionista) => void;
}) {
  const [dados, setDados] = useState<DadosFaccionista>(() =>
    faccionista
      ? {
          nome: faccionista.nome,
          contato: faccionista.contato,
          telefone: faccionista.telefone ? formatarTelefone(faccionista.telefone) : "",
          email: faccionista.email,
          endereco: faccionista.endereco,
          observacoes: faccionista.observacoes,
        }
      : VAZIO,
  );
  const salvar = useSalvarFaccionista(faccionista?.id);
  const erros = errosDosCampos(salvar.error);
  const erroGeral = salvar.error && Object.keys(erros).length === 0 ? mensagemDeErro(salvar.error) : null;

  function mudar(campo: keyof DadosFaccionista, valor: string) {
    setDados((atual) => ({ ...atual, [campo]: valor }));
  }

  function campo(chave: keyof DadosFaccionista, rotulo: string, props: Record<string, unknown> = {}) {
    const id = `faccionista-${chave}`;
    return (
      <div className="campo">
        <label htmlFor={id}>
          {rotulo} {chave !== "nome" && <span className="opcional">(opcional)</span>}
        </label>
        <input
          id={id}
          value={dados[chave]}
          onChange={(e) => mudar(chave, e.target.value)}
          aria-invalid={erros[chave] ? true : undefined}
          {...props}
        />
        {erros[chave] && <span className="erro-campo">{erros[chave]}</span>}
      </div>
    );
  }

  return (
    <JanelaFormulario
      aberta
      titulo={faccionista ? `Editar ${faccionista.nome}` : "Novo faccionista"}
      textoSalvar={faccionista ? "Salvar" : "Cadastrar faccionista"}
      processando={salvar.isPending}
      erro={erroGeral}
      aoSalvar={() =>
        salvar.mutate(dados, {
          onSuccess: (salvo) => {
            aoFechar();
            aoSalvar?.(salvo);
          },
        })
      }
      aoFechar={aoFechar}
    >
      {campo("nome", "Nome", { maxLength: 120, placeholder: "Ex.: Cristina Aparecida de Lima" })}
      {campo("contato", "Contato", { maxLength: 120, placeholder: "Com quem falar" })}
      <div className="campos-lado">
        {campo("telefone", "Telefone", { inputMode: "tel", maxLength: 20, placeholder: "(32) 99999-9999" })}
        {campo("email", "E-mail", { type: "email", maxLength: 254 })}
      </div>
      {campo("endereco", "Endereço", { maxLength: 250 })}
      <div className="campo">
        <label htmlFor="faccionista-observacoes">
          Observações <span className="opcional">(opcional)</span>
        </label>
        <textarea
          id="faccionista-observacoes"
          rows={3}
          value={dados.observacoes}
          onChange={(e) => mudar("observacoes", e.target.value)}
        />
      </div>
    </JanelaFormulario>
  );
}
