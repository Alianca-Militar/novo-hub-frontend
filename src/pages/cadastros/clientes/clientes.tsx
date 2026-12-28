import { mensagemDeErro } from "@/shared";
import { RefreshCw } from "lucide-react";
import { useDeferredValue, useState } from "react";

import { usePermissao } from "@/auth/use_permissao";
import { Busca } from "@/components/busca/busca";
import { Paginacao } from "@/components/paginacao/paginacao";

import {
  PARCEIRO,
  useClientes,
  useSincronizarClientes,
  useTiposCliente,
  type FiltrosClientes,
  type TipoParceiro,
} from "./clientes_api";

import "./clientes.css";

/** Cadastros › Clientes / Fornecedores: os parceiros que vieram do SAP (dos tipos marcados). Só leitura. */
export function Clientes({ tipo = "clientes" }: { tipo?: TipoParceiro }) {
  const txt = PARCEIRO[tipo];
  const [filtros, setFiltros] = useState<FiltrosClientes>({
    busca: "",
    grupo: "",
    status: "ativos",
    pagina: 1,
  });
  const buscaAdiada = useDeferredValue(filtros.busca);
  const { data, error, isPending, isFetching } = useClientes({ ...filtros, busca: buscaAdiada }, tipo);
  const { data: tipos } = useTiposCliente(tipo);
  const sincronizar = useSincronizarClientes(tipo);
  const podeEditar = usePermissao("cadastros")("editar");
  const ultima = data?.ultima_sincronizacao;

  function filtrar(mudanca: Partial<FiltrosClientes>) {
    setFiltros((atual) => ({ ...atual, ...mudanca, pagina: mudanca.pagina ?? 1 }));
  }

  return (
    <div className="pagina-clientes">
      <div className="filtros">
        <Busca
          valor={filtros.busca}
          aoMudar={(busca) => filtrar({ busca })}
          placeholder="Código, nome ou CPF/CNPJ"
        />
        <select
          aria-label={`Tipo de ${txt.singular}`}
          value={filtros.grupo}
          onChange={(e) => filtrar({ grupo: e.target.value })}
        >
          <option value="">Todos os tipos</option>
          {tipos
            ?.filter((t) => t.trazer)
            .map((t) => (
              <option key={t.codigo} value={t.codigo}>
                {t.nome}
              </option>
            ))}
        </select>
        <select
          aria-label="Situação"
          value={filtros.status}
          onChange={(e) => filtrar({ status: e.target.value as FiltrosClientes["status"] })}
        >
          <option value="ativos">Ativos</option>
          <option value="inativos">Inativos</option>
          <option value="todos">Todos</option>
        </select>
        <span className="sinc">
          {ultima
            ? `Última sincronização: ${new Date(ultima.inicio).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}${ultima.situacao === "erro" ? " (erro)" : ""}`
            : "Ainda não sincronizado"}
          {podeEditar && (
            <button
              type="button"
              className="botao botao-secundario botao-pequeno"
              disabled={sincronizar.isPending}
              onClick={() => sincronizar.mutate()}
            >
              <RefreshCw size={14} className={sincronizar.isPending ? "girando" : ""} />
              Sincronizar agora
            </button>
          )}
        </span>
      </div>

      {(error ?? sincronizar.error) && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error ?? sincronizar.error, `Não foi possível carregar os ${txt.plural}.`)}
        </div>
      )}
      {ultima?.situacao === "erro" && (
        <div className="alerta-erro">Erro na última sincronização: {ultima.erro}</div>
      )}

      <div className={`cartao tabela-rolagem${isFetching ? " atualizando" : ""}`}>
        <table className="tabela">
          <thead>
            <tr>
              <th>Código</th>
              <th>{txt.singular === "cliente" ? "Cliente" : "Fornecedor"}</th>
              <th>Tipo</th>
              <th>CPF/CNPJ</th>
              <th>Cidade</th>
              <th>Contato</th>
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
            {data?.results.length === 0 && (
              <tr>
                <td className="vazio" colSpan={6}>
                  Nenhum {txt.singular}. Marque os tipos que o HUB traz em <strong>{txt.abaTipos}</strong>.
                </td>
              </tr>
            )}
            {data?.results.map((c) => (
              <tr key={c.id} className={c.ativo ? "" : "inativo"}>
                <td className="codigo">{c.sap_codigo}</td>
                <td>
                  {c.nome}
                  {c.nome_fantasia && <small>{c.nome_fantasia}</small>}
                </td>
                <td>{c.grupo_nome || "—"}</td>
                <td>{c.documento || "—"}</td>
                <td>{c.cidade ? `${c.cidade}${c.uf ? `/${c.uf}` : ""}` : "—"}</td>
                <td>
                  {c.telefone}
                  {c.email && <small>{c.email}</small>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && (
        <Paginacao
          total={data.count}
          porPagina={100}
          pagina={filtros.pagina}
          aoMudar={(pagina) => filtrar({ pagina })}
          rotulo={txt.plural}
        />
      )}
    </div>
  );
}
