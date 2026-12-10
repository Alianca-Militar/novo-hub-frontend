import { mensagemDeErro } from "@/shared";
import { useDeferredValue, useState } from "react";

import { Busca } from "@/components/busca/busca";

import { useEntradas, useSaldos } from "./estoque_api";

import "./estoque.css";

const dataHora = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

/**
 * PCP → Estoque (provisório, até existir o módulo Estoque): saldo de produto acabado por SKU, que entra quando
 * a expedição recebe a caixa, e as últimas entradas.
 */
export function Estoque() {
  const [busca, setBusca] = useState("");
  const buscaAdiada = useDeferredValue(busca);
  const saldos = useSaldos(buscaAdiada);
  const entradas = useEntradas();
  const total = saldos.data?.reduce((soma, s) => soma + s.saldo, 0) ?? 0;

  return (
    <div className="pagina-estoque-pcp">
      <p className="ajuda">
        Produto acabado: entra quando a expedição recebe a caixa (Receber mercadoria no coletor).
      </p>

      <section>
        <div className="topo">
          <h2>
            Saldo por SKU <span>({total} peças)</span>
          </h2>
          <Busca valor={busca} aoMudar={setBusca} placeholder="Buscar por SKU, descrição ou referência" />
        </div>
        {saldos.error && (
          <div className="alerta-erro" role="alert">
            {mensagemDeErro(saldos.error, "Não foi possível carregar o estoque.")}
          </div>
        )}
        <div className={`cartao tabela-rolagem${saldos.isFetching ? " atualizando" : ""}`}>
          <table className="tabela">
            <thead>
              <tr>
                <th>Referência</th>
                <th>SKU</th>
                <th>Descrição</th>
                <th>Cor</th>
                <th>Tam.</th>
                <th className="numero">Saldo</th>
              </tr>
            </thead>
            <tbody>
              {saldos.isPending && (
                <tr>
                  <td className="vazio" colSpan={6}>
                    Carregando…
                  </td>
                </tr>
              )}
              {saldos.data?.length === 0 && (
                <tr>
                  <td className="vazio" colSpan={6}>
                    {busca ? "Nenhum SKU com essa busca." : "Nenhuma peça no estoque ainda."}
                  </td>
                </tr>
              )}
              {saldos.data?.map((s) => (
                <tr key={s.produto}>
                  <td>{s.referencia ?? "—"}</td>
                  <td className="codigo">{s.codigo}</td>
                  <td>{s.descricao}</td>
                  <td>{s.cor ?? "—"}</td>
                  <td>{s.tamanho ?? "—"}</td>
                  <td className="numero">{s.saldo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2>Últimas entradas</h2>
        <div className="cartao tabela-rolagem">
          <table className="tabela">
            <thead>
              <tr>
                <th>Data</th>
                <th>SKU</th>
                <th>Descrição</th>
                <th className="numero">Qtd</th>
                <th>Caixa</th>
                <th>OP</th>
                <th>Recebido por</th>
              </tr>
            </thead>
            <tbody>
              {entradas.data?.length === 0 && (
                <tr>
                  <td className="vazio" colSpan={7}>
                    Nenhuma entrada ainda.
                  </td>
                </tr>
              )}
              {entradas.data?.map((e) => (
                <tr key={e.id}>
                  <td>{dataHora(e.criado_em)}</td>
                  <td className="codigo">{e.codigo}</td>
                  <td>{e.descricao}</td>
                  <td className="numero">{e.quantidade}</td>
                  <td>{e.caixa ?? "—"}</td>
                  <td>{e.op ?? "—"}</td>
                  <td>{e.usuario ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
