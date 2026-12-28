import { mensagemDeErro } from "@/shared";
import { ArrowLeft, Trash2 } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { Confirmacao } from "@/components/confirmacao/confirmacao";

import { dataHora, nomeProduto, useAcaoInventario, useInventario } from "../estoque_api";

/** Estoque → Inventário: contar (leitor no PC ou digitando), conferir as diferenças e fechar. */
export function InventarioPagina() {
  const id = Number(useParams().id);
  const { data, error } = useInventario(id);
  const acao = useAcaoInventario(id);
  const pode = usePermissao("estoque");
  const [confirmar, setConfirmar] = useState<"fechar" | "cancelar" | null>(null);
  const [zerar, setZerar] = useState(false);

  if (error) {
    return (
      <div className="pagina-estoque-detalhe">
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar o inventário.")}
        </div>
      </div>
    );
  }
  if (!data) return <div className="carregando-tela">Carregando…</div>;

  const aberto = data.status === "aberto";
  const comDiferenca = data.contagens.filter((c) => c.diferenca !== 0).length;

  return (
    <div className="pagina-estoque-detalhe">
      <Link to="/estoque/inventarios" className="voltar">
        <ArrowLeft size={16} /> Inventários
      </Link>
      <div className="cabecalho-pagina">
        <div>
          <h1>
            {data.codigo} <span className="etiqueta">{data.status_rotulo}</span>
          </h1>
          <p>
            {data.escopo_descricao} · aberto por {data.aberto_por} em {dataHora(data.aberto_em)}
            {data.fechado_em &&
              ` · ${data.status_rotulo.toLowerCase()} por ${data.fechado_por} em ${dataHora(data.fechado_em)}`}
          </p>
        </div>
        {aberto && pode("aprovar") && (
          <div className="acoes-topo">
            <button className="botao botao-secundario" onClick={() => setConfirmar("cancelar")}>
              Cancelar inventário
            </button>
            <button className="botao botao-primario" onClick={() => setConfirmar("fechar")}>
              Fechar e ajustar
            </button>
          </div>
        )}
      </div>

      {aberto && pode("criar") && <Contar id={id} />}

      <section className="cartao bloco">
        <h2>
          Contagens ({data.contagens.length} SKUs, {comDiferenca} com diferença)
        </h2>
        <p className="ajuda">
          Diferença = contado − saldo na hora da contagem. Se entrou ou saiu peça depois, o ajuste não desfaz
          esse movimento.
        </p>
        <div className="tabela-rolagem">
          <table className="tabela">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Produto</th>
                <th className="numero">Contado</th>
                <th className="numero">Saldo na contagem</th>
                <th className="numero">Diferença</th>
                <th className="numero">Saldo agora</th>
                <th>Contado por</th>
                {aberto && pode("criar") && <th />}
              </tr>
            </thead>
            <tbody>
              {data.contagens.length === 0 && (
                <tr>
                  <td className="vazio" colSpan={8}>
                    Nada contado ainda.
                  </td>
                </tr>
              )}
              {data.contagens.map((c) => (
                <tr key={c.produto.id}>
                  <td>
                    <Link to={`/estoque/produtos/${c.produto.id}`}>{c.produto.codigo}</Link>
                    <small>{c.produto.referencia}</small>
                  </td>
                  <td>{nomeProduto(c.produto)}</td>
                  <td className="numero">
                    <strong>{c.contado}</strong>
                  </td>
                  <td className="numero">{c.saldo_na_contagem}</td>
                  <td
                    className={`numero ${c.diferenca > 0 ? "positivo" : c.diferenca < 0 ? "negativo" : ""}`}
                  >
                    {c.diferenca > 0 ? "+" : ""}
                    {c.diferenca}
                  </td>
                  <td className="numero">{c.saldo_atual}</td>
                  <td>
                    {c.contado_por}
                    <small>{dataHora(c.contado_em)}</small>
                  </td>
                  {aberto && pode("criar") && (
                    <td className="acoes">
                      <button
                        className="botao-link"
                        title="Tirar da contagem"
                        onClick={() =>
                          acao.mutate({ acao: "remover_contagem", dados: { produto: c.produto.id } })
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

      {aberto && !!data.nao_contados_total && (
        <section className="cartao bloco">
          <h2>Com saldo e ainda não contados ({data.nao_contados_total})</h2>
          <p className="ajuda">
            Ao fechar, você escolhe se estes ficam como estão ou se o saldo deles vai para zero (não foram
            achados).
          </p>
          <div className="tabela-rolagem">
            <table className="tabela">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Produto</th>
                  <th className="numero">Saldo</th>
                </tr>
              </thead>
              <tbody>
                {data.nao_contados?.map((n) => (
                  <tr key={n.produto.id}>
                    <td>{n.produto.codigo}</td>
                    <td>{nomeProduto(n.produto)}</td>
                    <td className="numero">{n.saldo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <Confirmacao
        aberta={confirmar === "fechar"}
        titulo={`Fechar o ${data.codigo}?`}
        textoConfirmar="Fechar e ajustar"
        processando={acao.isPending}
        erro={acao.error && confirmar ? mensagemDeErro(acao.error) : null}
        aoConfirmar={() =>
          acao.mutate(
            { acao: "fechar", dados: { zerar_nao_contados: zerar } },
            { onSuccess: () => setConfirmar(null) },
          )
        }
        aoCancelar={() => {
          acao.reset();
          setConfirmar(null);
        }}
      >
        <p>
          {comDiferenca} SKUs com diferença vão ganhar um ajuste com o motivo "Inventário {data.codigo}".
          Depois de fechado, não dá para reabrir.
        </p>
        {!!data.nao_contados_total && (
          <label className="campo-check">
            <input type="checkbox" checked={zerar} onChange={(e) => setZerar(e.target.checked)} />
            Zerar o saldo dos {data.nao_contados_total} SKUs não contados
          </label>
        )}
      </Confirmacao>

      <Confirmacao
        aberta={confirmar === "cancelar"}
        titulo={`Cancelar o ${data.codigo}?`}
        textoConfirmar="Cancelar inventário"
        tipo="perigo"
        processando={acao.isPending}
        erro={acao.error && confirmar ? mensagemDeErro(acao.error) : null}
        aoConfirmar={() => acao.mutate({ acao: "cancelar" }, { onSuccess: () => setConfirmar(null) })}
        aoCancelar={() => {
          acao.reset();
          setConfirmar(null);
        }}
      >
        <p>As contagens são descartadas e nenhum saldo é alterado.</p>
      </Confirmacao>
    </div>
  );
}

/** Leitor USB no PC (digita o EAN e Enter) ou digitação: sem quantidade soma 1; com quantidade, define. */
function Contar({ id }: { id: number }) {
  const acao = useAcaoInventario(id);
  const [codigo, setCodigo] = useState("");
  const [quantidade, setQuantidade] = useState("");
  const [ultimo, setUltimo] = useState<string | null>(null);
  const campo = useRef<HTMLInputElement>(null);

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (!codigo.trim()) return;
    const dados = { codigo: codigo.trim(), ...(quantidade !== "" ? { quantidade: Number(quantidade) } : {}) };
    acao.mutate(
      { acao: "contar", dados },
      {
        onSuccess: (inv) => {
          const c = inv.contagens.find(
            (x) => x.produto.ean === dados.codigo || x.produto.codigo === dados.codigo.toUpperCase(),
          );
          setUltimo(c ? `${c.produto.codigo}: ${c.contado} contadas` : null);
          setCodigo("");
          setQuantidade("");
        },
        onSettled: () => campo.current?.focus(),
      },
    );
  }

  return (
    <section className="cartao bloco">
      <h2>Contar</h2>
      <form className="filtros" onSubmit={enviar}>
        <div className="campo">
          <label htmlFor="codigo-contar">EAN ou SKU</label>
          <input
            id="codigo-contar"
            ref={campo}
            autoFocus
            autoComplete="off"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
          />
        </div>
        <div className="campo">
          <label htmlFor="qtd-contar">Quantidade (vazio = +1)</label>
          <input
            id="qtd-contar"
            type="number"
            min={0}
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
          />
        </div>
        <button className="botao botao-primario" disabled={acao.isPending}>
          Lançar
        </button>
        {ultimo && !acao.error && <span className="etiqueta sucesso">{ultimo}</span>}
      </form>
      {acao.error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(acao.error)}
        </div>
      )}
    </section>
  );
}
