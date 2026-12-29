import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { mensagemDeErro } from "@/shared";
import { RefreshCw } from "lucide-react";
import { useDeferredValue, useState } from "react";

import { api } from "@/api";
import { usePermissao } from "@/auth/use_permissao";
import { Busca } from "@/components/busca/busca";
import { Paginacao } from "@/components/paginacao/paginacao";

import type { UltimaSincronizacao } from "../clientes/clientes_api";
import type { Pagina } from "../produtos/produtos_api";

import "../clientes/clientes.css";

/** Espelha apps/cadastros/api/views_produtos_loja.py. */
interface ProdutoLoja {
  id: number;
  sap_codigo: string;
  descricao: string;
  grupo_codigo: number | null;
  codigo_barras: string;
  ativo: boolean;
  atualizado_sap: string | null;
}

type Status = "ativos" | "inativos" | "todos";
const CHAVE = ["cadastros", "produtos-loja"] as const;

/**
 * Cadastros › Produtos loja: itens de revenda (código PR) da base do SAP das lojas. Só leitura; atualizados a
 * cada 15 minutos. É o catálogo da Solicitação de Compra das lojas.
 */
export function ProdutosLoja() {
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState<Status>("ativos");
  const [pagina, setPagina] = useState(1);
  const termo = useDeferredValue(busca.trim());
  const params = new URLSearchParams({ status, page: String(pagina) });
  if (termo) params.set("busca", termo);
  const { data, error, isPending, isFetching } = useQuery({
    queryKey: [...CHAVE, params.toString()],
    queryFn: ({ signal }) =>
      api.get<
        Pagina<ProdutoLoja> & { ultima_sincronizacao: UltimaSincronizacao | null; configurado: boolean }
      >(`/cadastros/produtos-loja/?${params}`, { sinal: signal }),
    placeholderData: keepPreviousData,
  });
  const queryClient = useQueryClient();
  const sincronizar = useMutation({
    mutationFn: () => api.post<{ detail: string }>("/cadastros/produtos-loja/sincronizar/", {}),
    onSuccess: () => setTimeout(() => void queryClient.invalidateQueries({ queryKey: CHAVE }), 5000),
  });
  const podeEditar = usePermissao("cadastros")("editar");
  const ultima = data?.ultima_sincronizacao;

  return (
    <div className="pagina-clientes">
      <div className="filtros">
        <Busca
          valor={busca}
          aoMudar={(v) => {
            setBusca(v);
            setPagina(1);
          }}
          placeholder="Código, descrição ou código de barras"
        />
        <select
          aria-label="Situação"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as Status);
            setPagina(1);
          }}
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

      {data && !data.configurado && (
        <div className="alerta-erro">
          A base do SAP das lojas ainda não foi configurada (SAP_LOJA_EMPRESA, SAP_LOJA_USUARIO e
          SAP_LOJA_SENHA no .env do servidor).
        </div>
      )}
      {(error ?? sincronizar.error) && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error ?? sincronizar.error, "Não foi possível carregar os produtos.")}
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
              <th>Descrição</th>
              <th>Código de barras</th>
              <th className="numero">Grupo SAP</th>
              <th>Alterado no SAP</th>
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
            {data?.results.length === 0 && (
              <tr>
                <td className="vazio" colSpan={5}>
                  Nenhum produto.
                </td>
              </tr>
            )}
            {data?.results.map((p) => (
              <tr key={p.id} className={p.ativo ? "" : "inativo"}>
                <td className="codigo">{p.sap_codigo}</td>
                <td>{p.descricao}</td>
                <td>{p.codigo_barras || "—"}</td>
                <td className="numero">{p.grupo_codigo ?? "—"}</td>
                <td>
                  {p.atualizado_sap
                    ? new Date(`${p.atualizado_sap}T12:00:00`).toLocaleDateString("pt-BR")
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && (
        <Paginacao total={data.count} porPagina={100} pagina={pagina} aoMudar={setPagina} rotulo="produtos" />
      )}
    </div>
  );
}
