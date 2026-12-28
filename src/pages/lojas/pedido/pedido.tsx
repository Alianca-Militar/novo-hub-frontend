import { mensagemDeErro } from "@/shared";
import { ArrowLeft, Plus, Send, Trash2 } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Link, useParams } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { Confirmacao } from "@/components/confirmacao/confirmacao";

import {
  CLASSE_STATUS,
  dataCurta,
  dataHora,
  nomeProduto,
  useAcaoPedido,
  usePedido,
  useProdutosPedido,
  type ProdutoBusca,
} from "../pedidos_api";

import "../lojas_paginas.css";

/** Loja › Pedido: itens (padrão, personalizado, bordado), enviar para a fábrica, cancelar e o histórico. */
export function PedidoLoja() {
  const { loja, id } = useParams();
  const { data: pedido, error } = usePedido(Number(id));
  const acao = useAcaoPedido(Number(id));
  const pode = usePermissao("lojas");
  const [confirmar, setConfirmar] = useState<"enviar" | "cancelar" | null>(null);

  if (error)
    return <div className="alerta-erro">{mensagemDeErro(error, "Não foi possível carregar o pedido.")}</div>;
  if (!pedido) return <p className="ajuda">Carregando…</p>;

  const rascunho = pedido.status === "rascunho";
  const personalizado = pedido.tipo === "personalizado";
  const encerrado = pedido.status === "finalizado" || pedido.status === "cancelado";

  return (
    <div className="pagina-loja">
      <Link to={`/lojas/${loja}/${personalizado ? "personalizados" : "pedidos"}`} className="voltar">
        <ArrowLeft size={16} /> {personalizado ? "Personalizados" : "Pedidos"}
      </Link>
      <div className="cabecalho-pagina">
        <div>
          <h1>
            {pedido.codigo}{" "}
            <span className={`etiqueta ${CLASSE_STATUS[pedido.status] ?? ""}`}>{pedido.status_rotulo}</span>
            {personalizado && <span className="etiqueta destaque">personalizado</span>}
            {pedido.urgente && <span className="etiqueta perigo">urgente</span>}
          </h1>
          <p>
            {pedido.loja.nome} · criado por {pedido.criado_por} em {dataHora(pedido.criado_em)}
            {pedido.data_limite && ` · entregar até ${dataCurta(pedido.data_limite)}`}
            {pedido.observacao && ` · ${pedido.observacao}`}
          </p>
        </div>
        <div className="acoes-topo">
          {!encerrado && pode("excluir") && (
            <button className="botao botao-secundario" onClick={() => setConfirmar("cancelar")}>
              Cancelar pedido
            </button>
          )}
          {rascunho && pode("criar") && (
            <button
              className="botao botao-primario"
              disabled={pedido.itens.length === 0}
              onClick={() => setConfirmar("enviar")}
            >
              <Send size={16} /> Enviar para a fábrica
            </button>
          )}
        </div>
      </div>

      {acao.error && !confirmar && <div className="alerta-erro">{mensagemDeErro(acao.error)}</div>}

      {rascunho && pode("editar") && <ObservacaoPedido pedidoId={pedido.id} atual={pedido.observacao} />}

      {rascunho && pode("criar") && !personalizado && (
        <>
          <BuscarProdutos
            pedidoId={pedido.id}
            jaNoPedido={new Set(pedido.itens.map((i) => i.produto?.id ?? 0))}
          />
          <CamisasBordadas pedidoId={pedido.id} />
        </>
      )}
      {rascunho && pode("criar") && personalizado && <Personalizados pedidoId={pedido.id} />}

      <section className="cartao bloco">
        <h2>
          Itens · {pedido.pecas} peças
          {!rascunho && ` · ${pedido.reservadas} reservadas · ${pedido.pendentes} pendentes de produção`}
        </h2>
        <div className="tabela-rolagem">
          <table className="tabela">
            <thead>
              <tr>
                <th>Produto</th>
                <th className="numero">Quantidade</th>
                {!rascunho && (
                  <>
                    <th className="numero">Reservada</th>
                    <th className="numero">Pendente produção</th>
                    <th className="numero">Atendida</th>
                  </>
                )}
                {rascunho && <th />}
              </tr>
            </thead>
            <tbody>
              {pedido.itens.length === 0 && (
                <tr>
                  <td className="vazio" colSpan={5}>
                    Nenhum item ainda. Pesquise acima e clique em Adicionar.
                  </td>
                </tr>
              )}
              {pedido.itens.map((i) => (
                <tr key={i.id} className={rascunho && i.quantidade <= 0 ? "sem-quantidade" : ""}>
                  <td>
                    {i.produto ? nomeProduto(i.produto) : "Camisas bordadas"}
                    {i.tipo !== "padrao" && <span className="etiqueta destaque">{i.tipo_rotulo}</span>}
                    {i.tipo === "personalizado" && i.observacao && <small>{i.observacao}</small>}
                    {i.camisas.map((c) => (
                      <small key={c.id}>
                        {c.quantidade}× “{c.texto}” · {nomeProduto(c.produto_base)}
                        {c.bordada ? " · bordada" : ""}
                      </small>
                    ))}
                  </td>
                  <td className="numero">
                    {rascunho && pode("criar") && i.tipo !== "bordado" ? (
                      <CampoQuantidade pedidoId={pedido.id} itemId={i.id} atual={i.quantidade} />
                    ) : (
                      i.quantidade
                    )}
                  </td>
                  {!rascunho && (
                    <>
                      <td className="numero">{i.reservada || ""}</td>
                      <td className="numero">{i.pendente_producao || ""}</td>
                      <td className="numero">{i.atendida || ""}</td>
                    </>
                  )}
                  {rascunho && (
                    <td className="acoes">
                      <button
                        className="botao-link"
                        title="Tirar o item"
                        onClick={() => acao.mutate({ acao: "remover-item", dados: { item: i.id } })}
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

      <section className="cartao bloco">
        <h2>Histórico</h2>
        <ul className="historico">
          {pedido.historico.map((h, n) => (
            <li key={n}>
              <small>
                {dataHora(h.criado_em)} · {h.usuario ?? "sistema"}
              </small>{" "}
              {h.descricao}
            </li>
          ))}
        </ul>
      </section>

      <Confirmacao
        aberta={confirmar === "enviar"}
        titulo={`Enviar o ${pedido.codigo} para a fábrica?`}
        textoConfirmar="Enviar"
        processando={acao.isPending}
        erro={acao.error && confirmar ? mensagemDeErro(acao.error) : null}
        aoConfirmar={() => acao.mutate({ acao: "enviar" }, { onSuccess: () => setConfirmar(null) })}
        aoCancelar={() => {
          acao.reset();
          setConfirmar(null);
        }}
      >
        <p>
          O que tem no estoque fica reservado para este pedido; o que faltar vai para a fábrica produzir.
          Depois de enviado, não dá para mudar os itens.
        </p>
      </Confirmacao>
      <Confirmacao
        aberta={confirmar === "cancelar"}
        titulo={`Cancelar o ${pedido.codigo}?`}
        textoConfirmar="Cancelar pedido"
        tipo="perigo"
        processando={acao.isPending}
        erro={acao.error && confirmar ? mensagemDeErro(acao.error) : null}
        aoConfirmar={() => acao.mutate({ acao: "cancelar" }, { onSuccess: () => setConfirmar(null) })}
        aoCancelar={() => {
          acao.reset();
          setConfirmar(null);
        }}
      >
        <p>As reservas de estoque são liberadas e o pendente sai das demandas da fábrica.</p>
      </Confirmacao>
    </div>
  );
}

/** A quantidade digitada na lista: grava ao sair do campo ou com Enter. */
function CampoQuantidade({ pedidoId, itemId, atual }: { pedidoId: number; itemId: number; atual: number }) {
  const acao = useAcaoPedido(pedidoId);
  const [valor, setValor] = useState(atual ? String(atual) : "");
  function gravar() {
    const n = Number(valor) || 0;
    if (n !== atual) acao.mutate({ acao: "quantidade", dados: { item: itemId, quantidade: n } });
  }
  return (
    <input
      className="campo-quantidade"
      type="number"
      min={0}
      placeholder="Qtd."
      aria-label="Quantidade"
      value={valor}
      onChange={(e) => setValor(e.target.value)}
      onBlur={gravar}
      onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
    />
  );
}

/** A observação é do pedido (não do item). */
function ObservacaoPedido({ pedidoId, atual }: { pedidoId: number; atual: string }) {
  const acao = useAcaoPedido(pedidoId);
  const [valor, setValor] = useState(atual);
  return (
    <div className="form-item">
      <div className="campo" style={{ flex: 1 }}>
        <label htmlFor="obs-pedido-edit">Observação do pedido</label>
        <input
          id="obs-pedido-edit"
          maxLength={500}
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          onBlur={() => valor !== atual && acao.mutate({ acao: "editar", dados: { observacao: valor } })}
        />
      </div>
    </div>
  );
}

/**
 * Pesquisa por referência, EAN, código ou nome e vai adicionando: a lista do resultado não fecha, dá para adicionar
 * vários de uma vez; a quantidade é digitada depois, na lista de itens.
 */
function BuscarProdutos({ pedidoId, jaNoPedido }: { pedidoId: number; jaNoPedido: Set<number> }) {
  const acao = useAcaoPedido(pedidoId);
  const [busca, setBusca] = useState("");
  const produtos = useProdutosPedido(useDeferredValue(busca.trim()));

  function adicionar(p: ProdutoBusca) {
    acao.mutate({ acao: "itens", dados: { tipo: "padrao", produto: p.id } });
  }

  return (
    <section className="cartao bloco">
      <h2>Adicionar produtos</h2>
      <div className="form-item">
        <div className="campo" style={{ flex: 1, minWidth: 260 }}>
          <label htmlFor="busca-produto">Pesquisar</label>
          <input
            id="busca-produto"
            autoFocus
            placeholder="Referência, EAN, código ou nome"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>
        {busca && (
          <button type="button" className="botao botao-secundario" onClick={() => setBusca("")}>
            Limpar pesquisa
          </button>
        )}
      </div>
      {acao.error && <div className="alerta-erro">{mensagemDeErro(acao.error)}</div>}
      {produtos.data && (
        <div className="tabela-rolagem resultados-busca">
          <table className="tabela">
            <tbody>
              {produtos.data.length === 0 && (
                <tr>
                  <td className="vazio">Nada encontrado.</td>
                </tr>
              )}
              {produtos.data.map((p) => {
                const adicionado = jaNoPedido.has(p.id);
                return (
                  <tr key={p.id}>
                    <td>{nomeProduto(p)}</td>
                    <td className="numero">{p.disponivel} disponível</td>
                    <td className="acoes">
                      <button
                        type="button"
                        className={`botao botao-pequeno ${adicionado ? "botao-secundario" : "botao-primario"}`}
                        disabled={adicionado || acao.isPending}
                        onClick={() => adicionar(p)}
                      >
                        {adicionado ? (
                          "Adicionado"
                        ) : (
                          <>
                            <Plus size={14} /> Adicionar
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

interface LinhaBordado {
  produto: ProdutoBusca | null;
  texto: string;
  quantidade: string;
}

const LINHA_VAZIA: LinhaBordado = { produto: null, texto: "", quantidade: "1" };

/**
 * Camisas bordadas (como no HUB antigo): um bloco separado da pesquisa. Cada linha tem a camisa base (só produtos
 * de referência que aceita personalização), o texto a bordar e a quantidade.
 */
function CamisasBordadas({ pedidoId }: { pedidoId: number }) {
  const acao = useAcaoPedido(pedidoId);
  const [aberto, setAberto] = useState(false);
  const [linhas, setLinhas] = useState<LinhaBordado[]>([LINHA_VAZIA]);

  function mudar(n: number, mudanca: Partial<LinhaBordado>) {
    setLinhas((atual) => atual.map((l, i) => (i === n ? { ...l, ...mudanca } : l)));
  }

  function salvar() {
    const camisas = linhas
      .filter((l) => l.produto && l.texto.trim())
      .map((l) => ({ produto_base: l.produto!.id, texto: l.texto, quantidade: Number(l.quantidade) || 1 }));
    acao.mutate(
      { acao: "itens", dados: { tipo: "bordado", camisas } },
      {
        onSuccess: () => {
          setLinhas([LINHA_VAZIA]);
          setAberto(false);
        },
      },
    );
  }

  if (!aberto) {
    return (
      <button
        type="button"
        className="botao botao-secundario"
        style={{ alignSelf: "flex-start" }}
        onClick={() => setAberto(true)}
      >
        <Plus size={16} /> Camisas bordadas
      </button>
    );
  }

  const total = linhas.reduce(
    (soma, l) => soma + (l.produto && l.texto.trim() ? Number(l.quantidade) || 0 : 0),
    0,
  );

  return (
    <section className="cartao bloco">
      <h2>Camisas bordadas</h2>
      <p className="ajuda">
        Uma linha por nome/texto a bordar. A camisa base é o produto do estoque (só referências que aceitam
        personalização).
      </p>
      <div className="camisas">
        {linhas.map((l, n) => (
          <div key={n} className="linha-camisa form-item">
            <EscolherCamisa produto={l.produto} aoEscolher={(produto) => mudar(n, { produto })} />
            <input
              aria-label={`Texto a bordar ${n + 1}`}
              placeholder="Nome/texto a bordar"
              maxLength={120}
              style={{ flex: 1, minWidth: 180 }}
              value={l.texto}
              onChange={(e) => mudar(n, { texto: e.target.value })}
            />
            <input
              aria-label={`Quantidade ${n + 1}`}
              type="number"
              min={1}
              style={{ width: 80 }}
              value={l.quantidade}
              onChange={(e) => mudar(n, { quantidade: e.target.value })}
            />
            {linhas.length > 1 && (
              <button
                type="button"
                className="botao-link"
                title="Tirar a linha"
                onClick={() => setLinhas((atual) => atual.filter((_, i) => i !== n))}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="acoes-topo">
        <button
          type="button"
          className="botao botao-secundario botao-pequeno"
          onClick={() =>
            setLinhas((atual) => [...atual, { ...LINHA_VAZIA, produto: atual.at(-1)?.produto ?? null }])
          }
        >
          <Plus size={14} /> Outra linha
        </button>
        <span className="ajuda">Total: {total} camisas</span>
      </div>
      {acao.error && <div className="alerta-erro">{mensagemDeErro(acao.error)}</div>}
      <div className="acoes-topo">
        <button
          type="button"
          className="botao botao-primario"
          disabled={acao.isPending || total === 0}
          onClick={salvar}
        >
          Pôr no pedido
        </button>
        <button type="button" className="botao botao-secundario" onClick={() => setAberto(false)}>
          Fechar
        </button>
      </div>
    </section>
  );
}

/** Escolhe a camisa base de uma linha de bordado (pesquisa só entre os que aceitam personalização). */
function EscolherCamisa({
  produto,
  aoEscolher,
  placeholder = "Camisa base (referência, código…)",
}: {
  produto: ProdutoBusca | null;
  aoEscolher: (p: ProdutoBusca | null) => void;
  placeholder?: string;
}) {
  const [busca, setBusca] = useState("");
  const produtos = useProdutosPedido(useDeferredValue(busca.trim()), true);
  if (produto) {
    return (
      <span className="camisa-escolhida">
        {nomeProduto(produto)}{" "}
        <button type="button" className="botao-link" onClick={() => aoEscolher(null)}>
          trocar
        </button>
      </span>
    );
  }
  const opcoes = produtos.data ?? [];
  return (
    <span className="escolher-camisa">
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
      />
      {busca.trim().length >= 2 && produtos.data && (
        <ul>
          {opcoes.length === 0 && <li className="ajuda">Nenhum produto B2C que aceite personalização.</li>}
          {opcoes.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => aoEscolher(p)}>
                {nomeProduto(p)} <small>{p.disponivel} disp.</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </span>
  );
}

interface LinhaPersonalizado {
  produto: ProdutoBusca | null;
  quantidade: string;
  observacao: string;
}

const PERSONALIZADO_VAZIO: LinhaPersonalizado = { produto: null, quantidade: "1", observacao: "" };

/** Pedido personalizado: produtos B2C com Personalização, cada um com a sua observação (o que personalizar). */
function Personalizados({ pedidoId }: { pedidoId: number }) {
  const acao = useAcaoPedido(pedidoId);
  const [linhas, setLinhas] = useState<LinhaPersonalizado[]>([PERSONALIZADO_VAZIO]);
  const [erro, setErro] = useState<string | null>(null);

  function mudar(n: number, mudanca: Partial<LinhaPersonalizado>) {
    setLinhas((atual) => atual.map((l, i) => (i === n ? { ...l, ...mudanca } : l)));
  }

  const prontas = linhas.filter((l) => l.produto);
  const faltaObs = prontas.some((l) => !l.observacao.trim());

  async function salvar() {
    setErro(null);
    try {
      for (const l of prontas) {
        await acao.mutateAsync({
          acao: "itens",
          dados: {
            tipo: "personalizado",
            produto: l.produto!.id,
            quantidade: Number(l.quantidade) || 1,
            observacao: l.observacao,
          },
        });
      }
      setLinhas([PERSONALIZADO_VAZIO]);
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
  }

  return (
    <section className="cartao bloco bloco-largo">
      <h2>Adicionar produtos personalizados</h2>
      <p className="ajuda">
        Produtos B2C que aceitam personalização. Em cada um, descreva o que personalizar (nome, número,
        brasão…).
      </p>
      <div className="camisas">
        {linhas.map((l, n) => (
          <div key={n} className="linha-camisa form-item">
            <EscolherCamisa
              produto={l.produto}
              aoEscolher={(produto) => mudar(n, { produto })}
              placeholder="Produto (referência, código…)"
            />
            <input
              aria-label={`Quantidade ${n + 1}`}
              type="number"
              min={1}
              style={{ width: 80 }}
              value={l.quantidade}
              onChange={(e) => mudar(n, { quantidade: e.target.value })}
            />
            <input
              aria-label={`Personalização ${n + 1}`}
              placeholder="O que personalizar (obrigatório)"
              maxLength={300}
              style={{ flex: 2, minWidth: 220 }}
              value={l.observacao}
              onChange={(e) => mudar(n, { observacao: e.target.value })}
            />
            {linhas.length > 1 && (
              <button
                type="button"
                className="botao-link"
                title="Tirar a linha"
                onClick={() => setLinhas((atual) => atual.filter((_, i) => i !== n))}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        ))}
      </div>
      <button
        type="button"
        className="botao botao-secundario botao-pequeno"
        style={{ alignSelf: "flex-start" }}
        onClick={() => setLinhas((atual) => [...atual, PERSONALIZADO_VAZIO])}
      >
        <Plus size={14} /> Outro produto
      </button>
      {(erro || (faltaObs && prontas.length > 0)) && (
        <div className="alerta-erro">{erro ?? "Descreva a personalização de cada produto."}</div>
      )}
      <div className="acoes-topo">
        <button
          type="button"
          className="botao botao-primario"
          disabled={acao.isPending || prontas.length === 0 || faltaObs}
          onClick={() => void salvar()}
        >
          Pôr no pedido
        </button>
      </div>
    </section>
  );
}
