import { mensagemDeErro } from "@/shared";
import { ArrowLeft, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { BuscarFornecedor, BuscarProduto } from "./autocompletar";
import { reais, useCriarSolicitacao, type FornecedorBusca, type ProdutoLojaBusca } from "./compras_api";

import "../lojas_paginas.css";
import "./compras.css";

interface Linha {
  chave: number;
  produto: ProdutoLojaBusca | null;
  quantidade: string;
  preco: string;
}

const numero = (v: string) => Number(v.replace(/\./g, "").replace(",", ".")) || 0;
let proxima = 1;
const novaLinha = (): Linha => ({ chave: proxima++, produto: null, quantidade: "1", preco: "" });

/** Loja › Nova solicitação de compra: fornecedor (Cadastros › Fornecedores) e itens do catálogo PR. */
export function NovaSolicitacaoCompra() {
  const loja = Number(useParams().loja);
  const navegar = useNavigate();
  const criar = useCriarSolicitacao();
  const [fornecedor, setFornecedor] = useState<FornecedorBusca | null>(null);
  const [contato, setContato] = useState("");
  const [condicao, setCondicao] = useState("");
  const [prazo, setPrazo] = useState("");
  const [regime, setRegime] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [linhas, setLinhas] = useState<Linha[]>(() => [novaLinha()]);

  const total = linhas.reduce((s, l) => s + numero(l.quantidade) * numero(l.preco), 0);
  const mudar = (chave: number, mudanca: Partial<Linha>) =>
    setLinhas((atual) => atual.map((l) => (l.chave === chave ? { ...l, ...mudanca } : l)));

  function salvar() {
    if (!fornecedor) return;
    criar.mutate(
      {
        loja,
        fornecedor: fornecedor.id,
        contato,
        condicao_pagamento: condicao,
        prazo_entrega: prazo,
        regime_tributacao: regime,
        observacoes,
        itens: linhas
          .filter((l) => l.produto)
          .map((l) => ({
            produto: l.produto!.id,
            quantidade: numero(l.quantidade),
            preco_unitario: numero(l.preco).toFixed(2),
          })),
      },
      { onSuccess: (sc) => navegar(`/lojas/${loja}/compras/${sc.id}`) },
    );
  }

  const completo =
    fornecedor &&
    contato.trim() &&
    condicao.trim() &&
    prazo.trim() &&
    linhas.some((l) => l.produto) &&
    linhas.every((l) => !l.produto || (numero(l.quantidade) > 0 && numero(l.preco) > 0));

  return (
    <div className="pagina-loja pagina-compras">
      <Link to={`/lojas/${loja}/compras`} className="voltar">
        <ArrowLeft size={16} /> Voltar
      </Link>
      <h2>Nova solicitação de compra</h2>

      <section className="cartao bloco">
        <h3>Fornecedor</h3>
        {fornecedor ? (
          <div className="escolhido">
            <div>
              <strong>{fornecedor.nome}</strong>
              <small>
                {fornecedor.sap_codigo} · {fornecedor.documento || "sem CNPJ"}
                {fornecedor.nome_fantasia && ` · ${fornecedor.nome_fantasia}`}
              </small>
            </div>
            <button type="button" className="botao-link" onClick={() => setFornecedor(null)}>
              <X size={14} /> Trocar
            </button>
          </div>
        ) : (
          <BuscarFornecedor
            aoEscolher={(f) => {
              setFornecedor(f);
              if (!contato) setContato([f.telefone, f.email].filter(Boolean).join(" · "));
            }}
          />
        )}
        <div className="grade-campos">
          <div className="campo">
            <label htmlFor="sc-contato">Contato do fornecedor *</label>
            <input
              id="sc-contato"
              placeholder="Nome / telefone"
              maxLength={120}
              value={contato}
              onChange={(e) => setContato(e.target.value)}
            />
          </div>
          <div className="campo">
            <label htmlFor="sc-condicao">Condição de pagamento *</label>
            <input
              id="sc-condicao"
              placeholder="Ex.: 30/60/90 dias"
              maxLength={80}
              value={condicao}
              onChange={(e) => setCondicao(e.target.value)}
            />
          </div>
          <div className="campo">
            <label htmlFor="sc-prazo">Prazo de entrega médio *</label>
            <input
              id="sc-prazo"
              placeholder="Ex.: 15 dias"
              maxLength={60}
              value={prazo}
              onChange={(e) => setPrazo(e.target.value)}
            />
          </div>
          <div className="campo">
            <label htmlFor="sc-regime">Regime de tributação (opcional)</label>
            <input
              id="sc-regime"
              placeholder="Simples / Lucro Presumido…"
              maxLength={60}
              value={regime}
              onChange={(e) => setRegime(e.target.value)}
            />
          </div>
        </div>
      </section>

      <section className="cartao bloco">
        <h3>Itens a comprar</h3>
        <div className="tabela-rolagem">
          <table className="tabela itens-sc">
            <thead>
              <tr>
                <th>Item * (catálogo PR)</th>
                <th className="numero">Qtd *</th>
                <th className="numero">Preço un. *</th>
                <th className="numero">Subtotal</th>
                <th aria-label="Remover" />
              </tr>
            </thead>
            <tbody>
              {linhas.map((l) => (
                <tr key={l.chave}>
                  <td className="coluna-item">
                    {l.produto ? (
                      <div className="escolhido">
                        <div>
                          <strong>{l.produto.codigo}</strong>
                          <small>{l.produto.descricao}</small>
                        </div>
                        <button
                          type="button"
                          className="botao-link"
                          onClick={() => mudar(l.chave, { produto: null })}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <BuscarProduto aoEscolher={(p) => mudar(l.chave, { produto: p })} />
                    )}
                  </td>
                  <td className="numero">
                    <input
                      aria-label="Quantidade"
                      inputMode="numeric"
                      value={l.quantidade}
                      onChange={(e) => mudar(l.chave, { quantidade: e.target.value.replace(/\D/g, "") })}
                    />
                  </td>
                  <td className="numero">
                    <input
                      aria-label="Preço unitário"
                      inputMode="decimal"
                      placeholder="0,00"
                      value={l.preco}
                      onChange={(e) => mudar(l.chave, { preco: e.target.value.replace(/[^\d,.]/g, "") })}
                    />
                  </td>
                  <td className="numero">{reais(numero(l.quantidade) * numero(l.preco))}</td>
                  <td>
                    {linhas.length > 1 && (
                      <button
                        type="button"
                        className="botao-link perigo"
                        aria-label="Remover item"
                        onClick={() => setLinhas((atual) => atual.filter((x) => x.chave !== l.chave))}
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
        <div className="rodape-itens">
          <button
            type="button"
            className="botao botao-secundario botao-pequeno"
            onClick={() => setLinhas((a) => [...a, novaLinha()])}
          >
            <Plus size={14} /> Adicionar item
          </button>
          <strong>Total: {reais(total)}</strong>
        </div>
        <p className="ajuda">
          Até R$ 1.000,00 a solicitação é aprovada automaticamente (enquanto o total automático do mês não
          passar de R$ 20.000,00; só tarjeta é sempre automática). Acima disso, vai para aprovação do
          Financeiro.
        </p>
      </section>

      <section className="cartao bloco">
        <div className="campo">
          <label htmlFor="sc-obs">Observações</label>
          <textarea
            id="sc-obs"
            rows={3}
            maxLength={500}
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
          />
        </div>
      </section>

      {criar.error && <div className="alerta-erro">{mensagemDeErro(criar.error)}</div>}
      <div className="acoes-topo">
        <Link to={`/lojas/${loja}/compras`} className="botao botao-secundario">
          Cancelar
        </Link>
        <button className="botao botao-primario" disabled={!completo || criar.isPending} onClick={salvar}>
          {criar.isPending ? "Enviando…" : "Enviar solicitação"}
        </button>
      </div>
    </div>
  );
}
