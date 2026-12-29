import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { mensagemDeErro } from "@/shared";
import { Trash2 } from "lucide-react";
import { useDeferredValue, useState } from "react";

import { api } from "@/api";
import { usePermissao } from "@/auth/use_permissao";
import { Busca } from "@/components/busca/busca";
import { Confirmacao } from "@/components/confirmacao/confirmacao";
import { Paginacao } from "@/components/paginacao/paginacao";
import { BuscarProduto } from "@/pages/lojas/compras/autocompletar";

import type { Pagina } from "../produtos/produtos_api";

import "../clientes/clientes.css";
import "@/pages/lojas/compras/compras.css";

/** Espelha apps/cadastros/api/views_de_para.py. */
interface DePara {
  id: number;
  fornecedor_cnpj: string;
  fornecedor_nome: string;
  codigo_fornecedor: string;
  descricao_fornecedor: string;
  ean: string;
  unidade_fornecedor: string;
  produto: number;
  produto_codigo: string;
  produto_descricao: string;
  fator: string;
  atualizado_por: string | null;
  atualizado_em: string;
}

const CHAVE = ["cadastros", "de-para"] as const;

/**
 * Cadastros › De-para fornecedor: o código do produto no fornecedor (XML da nota) → o produto PR. Nasce na
 * conferência de compras das lojas; aqui dá para trocar o produto, o fator ou apagar.
 */
export function DeParaFornecedor() {
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(1);
  const termo = useDeferredValue(busca.trim());
  const params = new URLSearchParams({ page: String(pagina) });
  if (termo) params.set("busca", termo);
  const cliente = useQueryClient();
  const { data, error, isPending, isFetching } = useQuery({
    queryKey: [...CHAVE, params.toString()],
    queryFn: ({ signal }) =>
      api.get<Pagina<DePara>>(`/cadastros/de-para-fornecedor/?${params}`, { sinal: signal }),
    placeholderData: keepPreviousData,
  });
  const alterar = useMutation({
    mutationFn: ({ id, dados }: { id: number; dados: Partial<Pick<DePara, "produto" | "fator">> }) =>
      api.patch<DePara>(`/cadastros/de-para-fornecedor/${id}/`, dados),
    onSuccess: () => void cliente.invalidateQueries({ queryKey: CHAVE }),
  });
  const apagar = useMutation({
    mutationFn: (id: number) => api.delete(`/cadastros/de-para-fornecedor/${id}/`),
    onSuccess: () => {
      setApagando(null);
      void cliente.invalidateQueries({ queryKey: CHAVE });
    },
  });
  const pode = usePermissao("cadastros");
  const [trocando, setTrocando] = useState<number | null>(null);
  const [apagando, setApagando] = useState<DePara | null>(null);

  return (
    <div className="pagina-clientes pagina-compras">
      <div className="filtros">
        <Busca
          valor={busca}
          aoMudar={(v) => {
            setBusca(v);
            setPagina(1);
          }}
          placeholder="Fornecedor, CNPJ, código ou descrição"
        />
        <p className="ajuda">
          Criado ao concluir a conferência das notas nas lojas: na próxima nota do fornecedor o item já vem
          vinculado.
        </p>
      </div>
      {(error ?? alterar.error) && (
        <div className="alerta-erro">
          {mensagemDeErro(error ?? alterar.error, "Não foi possível carregar.")}
        </div>
      )}
      <div className={`cartao tabela-rolagem${isFetching ? " atualizando" : ""}`}>
        <table className="tabela">
          <thead>
            <tr>
              <th>Fornecedor</th>
              <th>Na nota</th>
              <th>Produto PR</th>
              <th className="numero">Fator</th>
              <th>Atualizado</th>
              <th aria-label="Ações" />
            </tr>
          </thead>
          <tbody>
            {(data?.results.length ?? 0) === 0 && (
              <tr>
                <td className="vazio" colSpan={6}>
                  {isPending ? "Carregando…" : "Nenhum de-para ainda."}
                </td>
              </tr>
            )}
            {data?.results.map((d) => (
              <tr key={d.id}>
                <td>
                  {d.fornecedor_nome || "—"}
                  <small>{d.fornecedor_cnpj}</small>
                </td>
                <td>
                  <strong>{d.codigo_fornecedor}</strong> {d.descricao_fornecedor}
                  <small>
                    {d.unidade_fornecedor}
                    {d.ean && ` · EAN ${d.ean}`}
                  </small>
                </td>
                <td>
                  {trocando === d.id ? (
                    <BuscarProduto
                      aoEscolher={(p) =>
                        alterar.mutate(
                          { id: d.id, dados: { produto: p.id } },
                          { onSuccess: () => setTrocando(null) },
                        )
                      }
                    />
                  ) : (
                    <>
                      <strong>{d.produto_codigo}</strong>
                      <small>{d.produto_descricao}</small>
                      {pode("editar") && (
                        <button type="button" className="botao-link" onClick={() => setTrocando(d.id)}>
                          Trocar
                        </button>
                      )}
                    </>
                  )}
                </td>
                <td className="numero">
                  {pode("editar") ? (
                    <input
                      aria-label="Fator"
                      className="campo-fator"
                      defaultValue={Number(d.fator).toLocaleString("pt-BR")}
                      inputMode="decimal"
                      onBlur={(e) => {
                        const v = e.target.value.replace(/\./g, "").replace(",", ".");
                        if (v && Number(v) !== Number(d.fator))
                          alterar.mutate({ id: d.id, dados: { fator: v } });
                      }}
                    />
                  ) : (
                    Number(d.fator).toLocaleString("pt-BR")
                  )}
                </td>
                <td>
                  {new Date(d.atualizado_em).toLocaleDateString("pt-BR")}
                  {d.atualizado_por && <small>{d.atualizado_por}</small>}
                </td>
                <td>
                  {pode("excluir") && (
                    <button
                      type="button"
                      className="botao-link perigo"
                      aria-label="Apagar"
                      onClick={() => setApagando(d)}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && (
        <Paginacao total={data.count} porPagina={100} pagina={pagina} aoMudar={setPagina} rotulo="vínculos" />
      )}
      <Confirmacao
        aberta={!!apagando}
        titulo="Apagar este de-para?"
        textoConfirmar="Apagar"
        tipo="perigo"
        processando={apagar.isPending}
        erro={apagar.error ? mensagemDeErro(apagar.error) : null}
        aoConfirmar={() => apagando && apagar.mutate(apagando.id)}
        aoCancelar={() => setApagando(null)}
      >
        Na próxima nota, o item {apagando?.codigo_fornecedor} precisará ser vinculado de novo.
      </Confirmacao>
    </div>
  );
}
