import { mensagemDeErro } from "@/shared";
import { ArrowLeft, Trash2 } from "lucide-react";
import { useDeferredValue, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { Confirmacao } from "@/components/confirmacao/confirmacao";

import { dataHora, nomeProduto, useAcaoPicking, usePicking, useProdutosEstoque } from "../estoque_api";

/** Estoque → Picking: pôr os SKUs (reserva), acompanhar a bipagem do coletor e concluir (baixa o saldo). */
export function PickingPagina() {
  const id = Number(useParams().id);
  const { data, error } = usePicking(id);
  const acao = useAcaoPicking(id);
  const pode = usePermissao("estoque");
  const [confirmar, setConfirmar] = useState<"concluir" | "cancelar" | null>(null);

  if (error) {
    return (
      <div className="pagina-estoque-detalhe">
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar o picking.")}
        </div>
      </div>
    );
  }
  if (!data) return <div className="carregando-tela">Carregando…</div>;

  const aberto = data.status === "aberto";
  const tudoBipado = data.itens.length > 0 && data.itens.every((i) => i.bipada === i.quantidade);
  const podeConcluir = aberto && pode("criar") && (tudoBipado || pode("aprovar"));

  return (
    <div className="pagina-estoque-detalhe">
      <Link to="/estoque/pickings" className="voltar">
        <ArrowLeft size={16} /> Pickings
      </Link>
      <div className="cabecalho-pagina">
        <div>
          <h1>
            {data.codigo} <span className="etiqueta">{data.status_rotulo}</span>
          </h1>
          <p>
            {data.destino || "Sem destino"} · criado por {data.criado_por} em {dataHora(data.criado_em)}
            {data.concluido_em &&
              ` · ${data.status_rotulo.toLowerCase()} por ${data.concluido_por} em ${dataHora(data.concluido_em)}`}
            {data.manual && " (sem bipar)"}
          </p>
        </div>
        {aberto && pode("criar") && (
          <div className="acoes-topo">
            <button className="botao botao-secundario" onClick={() => setConfirmar("cancelar")}>
              Cancelar picking
            </button>
            {data.bipadas > 0 && (
              <button
                className="botao botao-secundario"
                onClick={() => acao.mutate({ acao: "zerar_bipagem" })}
              >
                Recomeçar conferência
              </button>
            )}
            {podeConcluir && (
              <button className="botao botao-primario" onClick={() => setConfirmar("concluir")}>
                Concluir e baixar
              </button>
            )}
          </div>
        )}
      </div>

      {acao.error && !confirmar && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(acao.error)}
        </div>
      )}

      {aberto && pode("criar") && <PorItem id={id} />}

      <section className="cartao bloco">
        <h2>
          Itens · {data.bipadas} de {data.pecas} peças bipadas
        </h2>
        <div className="tabela-rolagem">
          <table className="tabela">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Produto</th>
                <th className="numero">Quantidade</th>
                <th className="numero">Bipadas</th>
                <th className="numero">Saldo</th>
                {aberto && pode("criar") && <th />}
              </tr>
            </thead>
            <tbody>
              {data.itens.length === 0 && (
                <tr>
                  <td className="vazio" colSpan={6}>
                    Nenhum item. Busque o SKU acima.
                  </td>
                </tr>
              )}
              {data.itens.map((i) => (
                <tr key={i.produto.id}>
                  <td>
                    <Link to={`/estoque/produtos/${i.produto.id}`}>{i.produto.codigo}</Link>
                    <small>{i.produto.ean}</small>
                  </td>
                  <td>{nomeProduto(i.produto)}</td>
                  <td className="numero">{i.quantidade}</td>
                  <td className={`numero ${i.bipada === i.quantidade ? "positivo" : ""}`}>{i.bipada}</td>
                  <td className="numero">{i.saldo}</td>
                  {aberto && pode("criar") && (
                    <td className="acoes">
                      <button
                        className="botao-link"
                        title="Tirar do picking"
                        onClick={() =>
                          acao.mutate({ acao: "item", dados: { produto: i.produto.id, quantidade: 0 } })
                        }
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Confirmacao
        aberta={confirmar === "concluir"}
        titulo={`Concluir o ${data.codigo}?`}
        textoConfirmar={tudoBipado ? "Concluir e baixar" : "Concluir sem bipar"}
        processando={acao.isPending}
        erro={acao.error && confirmar ? mensagemDeErro(acao.error) : null}
        aoConfirmar={() =>
          acao.mutate(
            { acao: "concluir", dados: { manual: !tudoBipado } },
            { onSuccess: () => setConfirmar(null) },
          )
        }
        aoCancelar={() => {
          acao.reset();
          setConfirmar(null);
        }}
      >
        <p>
          {data.pecas} peças saem do estoque.
          {!tudoBipado &&
            " A conferência não está completa: vai ficar registrado que foi concluído sem bipar."}
        </p>
      </Confirmacao>

      <Confirmacao
        aberta={confirmar === "cancelar"}
        titulo={`Cancelar o ${data.codigo}?`}
        textoConfirmar="Cancelar picking"
        tipo="perigo"
        processando={acao.isPending}
        erro={acao.error && confirmar ? mensagemDeErro(acao.error) : null}
        aoConfirmar={() => acao.mutate({ acao: "cancelar" }, { onSuccess: () => setConfirmar(null) })}
        aoCancelar={() => {
          acao.reset();
          setConfirmar(null);
        }}
      >
        <p>As reservas são liberadas e nada sai do estoque.</p>
      </Confirmacao>
    </div>
  );
}

/** Buscar o SKU (só os com disponível) e pôr a quantidade. Pôr de novo o mesmo SKU troca a quantidade. */
function PorItem({ id }: { id: number }) {
  const acao = useAcaoPicking(id);
  const [busca, setBusca] = useState("");
  const [produto, setProduto] = useState("");
  const [quantidade, setQuantidade] = useState("");
  const buscaAdiada = useDeferredValue(busca.trim());
  const produtos = useProdutosEstoque({ busca: buscaAdiada, com_saldo: "1" });

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (!produto || !quantidade) return;
    acao.mutate(
      { acao: "item", dados: { produto: Number(produto), quantidade: Number(quantidade) } },
      {
        onSuccess: () => {
          setProduto("");
          setQuantidade("");
        },
      },
    );
  }

  return (
    <section className="cartao bloco">
      <h2>Pôr SKU</h2>
      <form className="filtros" onSubmit={enviar}>
        <div className="campo">
          <label htmlFor="busca-sku">Buscar</label>
          <input
            id="busca-sku"
            placeholder="SKU, EAN ou referência"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>
        <div className="campo" style={{ flex: 1, minWidth: 260 }}>
          <label htmlFor="sku">SKU (disponível)</label>
          <select id="sku" value={produto} onChange={(e) => setProduto(e.target.value)}>
            <option value="">{buscaAdiada ? "Escolha…" : "Digite ao lado para buscar"}</option>
            {buscaAdiada &&
              produtos.data?.resultados
                .filter((p) => p.disponivel > 0)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.codigo} · {nomeProduto(p)} · {p.disponivel} disp.
                  </option>
                ))}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="qtd-item">Quantidade</label>
          <input
            id="qtd-item"
            type="number"
            min={1}
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
          />
        </div>
        <button className="botao botao-primario" disabled={acao.isPending || !produto || !quantidade}>
          Pôr
        </button>
      </form>
      {acao.error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(acao.error)}
        </div>
      )}
    </section>
  );
}
