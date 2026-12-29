import { errosDosCampos, mensagemDeErro } from "@/shared";
import { Pencil, Plus } from "lucide-react";
import { useDeferredValue, useState, type InputHTMLAttributes } from "react";

import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import {
  buscarNoNfecloud,
  mascaraCep,
  mascaraCnpj,
  UFS,
  useLojasAdmin,
  useMunicipios,
  useParceirosSap,
  useSalvarLoja,
  type DadosLoja,
  type Loja,
} from "./lojas_api";

import "./lojas.css";

/** Administração › Lojas: as lojas do grupo, cada uma vinculada ao cadastro dela no SAP (o cliente da nota). */
export function AdminLojas() {
  const { data, error, isPending } = useLojasAdmin();
  const [editando, setEditando] = useState<Loja | "nova" | null>(null);

  return (
    <div className="pagina-admin-lojas">
      <div className="cabecalho-pagina">
        <div>
          <h1>Lojas</h1>
          <p>
            Lojas que fazem pedidos para a fábrica (Comercial › Lojas). Vincule cada uma ao cadastro dela no
            SAP e, no cadastro do usuário, marque as lojas que ele enxerga.
          </p>
        </div>
        <button className="botao botao-primario" onClick={() => setEditando("nova")}>
          <Plus size={16} /> Nova loja
        </button>
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar as lojas.")}
        </div>
      )}

      <div className="cartao tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>Sigla</th>
              <th>Loja</th>
              <th>Cidade</th>
              <th>Cadastro no SAP</th>
              <th className="numero">Usuários</th>
              <th>Situação</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {isPending && (
              <tr>
                <td className="vazio" colSpan={7}>
                  Carregando…
                </td>
              </tr>
            )}
            {data?.length === 0 && (
              <tr>
                <td className="vazio" colSpan={7}>
                  Nenhuma loja cadastrada.
                </td>
              </tr>
            )}
            {data?.map((loja) => (
              <tr key={loja.id}>
                <td>
                  <strong>{loja.sigla ?? "—"}</strong>
                </td>
                <td>
                  {loja.nome} {loja.matriz && <span className="etiqueta">Matriz</span>}
                  {loja.cnpj && <small className="bloco">{loja.cnpj}</small>}
                </td>
                <td>{loja.cidade ? `${loja.cidade}/${loja.uf}` : "—"}</td>
                <td>
                  {loja.sap_codigo ? (
                    <>
                      {loja.sap_codigo} <small>{loja.sap_nome}</small>
                    </>
                  ) : (
                    <span className="etiqueta destaque">Não vinculada</span>
                  )}
                </td>
                <td className="numero">{loja.usuarios_n}</td>
                <td>
                  <span className={`etiqueta ${loja.ativa ? "sucesso" : "neutra"}`}>
                    {loja.ativa ? "Ativa" : "Inativa"}
                  </span>
                </td>
                <td className="acoes">
                  <button className="botao-link" onClick={() => setEditando(loja)} title="Editar">
                    <Pencil size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editando && (
        <JanelaLoja loja={editando === "nova" ? undefined : editando} aoFechar={() => setEditando(null)} />
      )}
    </div>
  );
}

const VAZIA: DadosLoja = {
  sigla: "",
  nome: "",
  razao_social: "",
  cnpj: "",
  inscricao_estadual: "",
  email: "",
  cep: "",
  endereco: "",
  uf: "",
  cidade: "",
  matriz: false,
  ativa: true,
  sap_codigo: "",
  sap_nome: "",
  nfecloud_id: "",
};

function JanelaLoja({ loja, aoFechar }: { loja?: Loja; aoFechar: () => void }) {
  const [dados, setDados] = useState<DadosLoja>(() => (loja ? { ...loja, sigla: loja.sigla ?? "" } : VAZIA));
  const [busca, setBusca] = useState("");
  const parceiros = useParceirosSap(useDeferredValue(busca.trim()));
  const municipios = useMunicipios(dados.uf);
  const salvar = useSalvarLoja(loja?.id);
  const erros = errosDosCampos(salvar.error);
  const [nfecloud, setNfecloud] = useState<{ buscando: boolean; mensagem: string; erro: boolean }>({
    buscando: false,
    mensagem: "",
    erro: false,
  });

  async function buscarNfecloud() {
    setNfecloud({ buscando: true, mensagem: "", erro: false });
    try {
      const empresa = await buscarNoNfecloud(dados.cnpj);
      setDados((atual) => ({ ...atual, nfecloud_id: empresa.id }));
      setNfecloud({ buscando: false, mensagem: `Achada: ${empresa.razao_social}`, erro: false });
    } catch (erro) {
      setNfecloud({ buscando: false, mensagem: mensagemDeErro(erro), erro: true });
    }
  }

  function alterar<C extends keyof DadosLoja>(campo: C, valor: DadosLoja[C]) {
    setDados((atual) => ({ ...atual, [campo]: valor }));
  }

  function campo(nome: keyof DadosLoja, rotulo: string, props: InputHTMLAttributes<HTMLInputElement> = {}) {
    return (
      <div className="campo">
        <label htmlFor={`loja-${nome}`}>{rotulo}</label>
        <input
          id={`loja-${nome}`}
          value={String(dados[nome] ?? "")}
          onChange={(e) => alterar(nome, e.target.value as never)}
          aria-invalid={!!erros[nome]}
          {...props}
        />
        {erros[nome] && <span className="erro-campo">{erros[nome]}</span>}
      </div>
    );
  }

  const listaCidades = municipios.data ?? [];

  return (
    <JanelaFormulario
      aberta
      titulo={loja ? `Editar ${loja.nome}` : "Adicionar loja"}
      processando={salvar.isPending}
      erro={salvar.error && !Object.keys(erros).length ? mensagemDeErro(salvar.error) : null}
      aoFechar={aoFechar}
      aoSalvar={() => salvar.mutate(dados, { onSuccess: aoFechar })}
    >
      <div className="grade-loja">
        {campo("sigla", "Sigla", { maxLength: 10, placeholder: "JF" })}
        {campo("nome", "Nome fantasia", { maxLength: 60, placeholder: "Invictus Juiz de Fora" })}
      </div>
      {campo("razao_social", "Razão social", { maxLength: 150 })}
      <div className="grade-loja">
        <div className="campo">
          <label htmlFor="loja-cnpj">CNPJ</label>
          <input
            id="loja-cnpj"
            inputMode="numeric"
            placeholder="00.000.000/0000-00"
            value={dados.cnpj}
            onChange={(e) => alterar("cnpj", mascaraCnpj(e.target.value))}
            aria-invalid={!!erros.cnpj}
          />
          {erros.cnpj && <span className="erro-campo">{erros.cnpj}</span>}
        </div>
        {campo("inscricao_estadual", "Inscrição estadual", { maxLength: 20 })}
      </div>
      <div className="grade-loja">
        {campo("email", "E-mail", { type: "email", maxLength: 254 })}
        <div className="campo">
          <label htmlFor="loja-cep">CEP</label>
          <input
            id="loja-cep"
            inputMode="numeric"
            placeholder="00000-000"
            value={dados.cep}
            onChange={(e) => alterar("cep", mascaraCep(e.target.value))}
            aria-invalid={!!erros.cep}
          />
          {erros.cep && <span className="erro-campo">{erros.cep}</span>}
        </div>
      </div>
      {campo("endereco", "Endereço", { maxLength: 200, placeholder: "Rua, número, complemento · bairro" })}
      <div className="grade-loja">
        <div className="campo">
          <label htmlFor="loja-uf">UF</label>
          <select
            id="loja-uf"
            value={dados.uf}
            onChange={(e) => setDados((atual) => ({ ...atual, uf: e.target.value, cidade: "" }))}
          >
            <option value="">Selecione</option>
            {UFS.map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </select>
          {erros.uf && <span className="erro-campo">{erros.uf}</span>}
        </div>
        <div className="campo">
          <label htmlFor="loja-cidade">Cidade</label>
          {listaCidades.length > 0 ? (
            <select id="loja-cidade" value={dados.cidade} onChange={(e) => alterar("cidade", e.target.value)}>
              <option value="">Selecione</option>
              {listaCidades.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          ) : (
            <input
              id="loja-cidade"
              maxLength={100}
              disabled={!dados.uf}
              placeholder={dados.uf ? "" : "Escolha a UF primeiro"}
              value={dados.cidade}
              onChange={(e) => alterar("cidade", e.target.value)}
            />
          )}
        </div>
      </div>

      <div className="campo">
        <label htmlFor="busca-sap">Código no SAP</label>
        {dados.sap_codigo ? (
          <div className="vinculo-sap">
            <span>
              <strong>{dados.sap_codigo}</strong> · {dados.sap_nome}
            </span>
            <button
              type="button"
              className="botao-link"
              onClick={() => setDados((atual) => ({ ...atual, sap_codigo: "", sap_nome: "" }))}
            >
              Trocar
            </button>
          </div>
        ) : (
          <>
            <input
              id="busca-sap"
              placeholder="Código (C00012) ou parte do nome no SAP"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
            {parceiros.error && <span className="erro-campo">{mensagemDeErro(parceiros.error)}</span>}
            {parceiros.isFetching && <span className="ajuda">Procurando no SAP…</span>}
            {parceiros.data && (
              <ul className="resultados-sap">
                {parceiros.data.length === 0 && <li className="ajuda">Nada encontrado.</li>}
                {parceiros.data.map((p) => (
                  <li key={p.codigo}>
                    <button
                      type="button"
                      onClick={() =>
                        setDados((atual) => ({ ...atual, sap_codigo: p.codigo, sap_nome: p.nome }))
                      }
                    >
                      <strong>{p.codigo}</strong> {p.nome} {p.documento && <small>{p.documento}</small>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      <div className="campo">
        <label htmlFor="loja-nfecloud_id">ID no nfecloud (XMLs das notas de entrada)</label>
        <div className="vinculo-sap">
          <input
            id="loja-nfecloud_id"
            inputMode="numeric"
            placeholder="ex.: 5621"
            value={dados.nfecloud_id}
            onChange={(e) => alterar("nfecloud_id", e.target.value.replace(/\D/g, ""))}
          />
          <button
            type="button"
            className="botao botao-secundario botao-pequeno"
            disabled={nfecloud.buscando || dados.cnpj.replace(/\D/g, "").length !== 14}
            title={dados.cnpj ? "Procura a empresa pelo CNPJ da loja" : "Preencha o CNPJ da loja"}
            onClick={() => void buscarNfecloud()}
          >
            {nfecloud.buscando ? "Buscando…" : "Buscar no nfecloud"}
          </button>
        </div>
        {nfecloud.mensagem && (
          <span className={nfecloud.erro ? "erro-campo" : "ajuda"}>{nfecloud.mensagem}</span>
        )}
      </div>

      <label className="campo-check">
        <input type="checkbox" checked={dados.matriz} onChange={(e) => alterar("matriz", e.target.checked)} />
        É a matriz
      </label>
      <label className="campo-check">
        <input type="checkbox" checked={dados.ativa} onChange={(e) => alterar("ativa", e.target.checked)} />
        Loja ativa
      </label>
    </JanelaFormulario>
  );
}
