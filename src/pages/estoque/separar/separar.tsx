import { mensagemDeErro } from "@/shared";
import { PackagePlus } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";

import { usePermissao } from "@/auth/use_permissao";

import { dataHora, nomeProduto, TIPO_ITEM, useFilaSeparacao, useGerarPicking } from "../estoque_api";

const data = (iso: string | null) => (iso ? new Date(`${iso}T12:00`).toLocaleDateString("pt-BR") : "—");

/** Estoque › Separar pedidos: o que os pedidos das lojas têm pronto (reservado; bordado/personalizado feito).
 * Marca os pedidos de uma loja e gera um picking (a carga), bipado no coletor. */
export function SepararPedidos() {
  const [loja, setLoja] = useState("");
  const [marcados, setMarcados] = useState<number[]>([]);
  const { data: fila, error, isPending } = useFilaSeparacao(loja);
  const gerar = useGerarPicking();
  const navegar = useNavigate();
  const pode = usePermissao("estoque");

  const pedidos = fila?.pedidos ?? [];
  const escolhidos = pedidos.filter((p) => marcados.includes(p.id));
  const lojaEscolhida = escolhidos[0]?.loja.id;
  const pecas = escolhidos.reduce((s, p) => s + p.pecas, 0);

  function alternar(id: number) {
    setMarcados((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
  }

  return (
    <div>
      <div className="filtros">
        <select
          aria-label="Loja"
          value={loja}
          onChange={(e) => {
            setLoja(e.target.value);
            setMarcados([]);
          }}
        >
          <option value="">Todas as lojas</option>
          {fila?.lojas.map((l) => (
            <option key={l.id} value={l.id}>
              {l.sigla ? `${l.sigla} · ` : ""}
              {l.nome}
            </option>
          ))}
        </select>
        <p className="ajuda">
          Entra o que está reservado. Bordado só depois de bordado; personalizado só depois de feito. Uma
          carga junta pedidos de uma loja só.
        </p>
        {pode("criar") && (
          <button
            className="botao botao-primario direita"
            disabled={!escolhidos.length || gerar.isPending}
            onClick={() =>
              gerar.mutate(
                escolhidos.map((p) => p.id),
                { onSuccess: (p) => navegar(`/estoque/pickings/${p.id}`) },
              )
            }
          >
            <PackagePlus size={16} />
            {escolhidos.length
              ? `Gerar picking (${escolhidos.length} pedido${escolhidos.length > 1 ? "s" : ""}, ${pecas} peças)`
              : "Gerar picking"}
          </button>
        )}
      </div>

      {(error || gerar.error) && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error ?? gerar.error, "Não foi possível carregar a fila.")}
        </div>
      )}

      <div className="cartao tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th />
              <th>Pedido</th>
              <th>Itens prontos</th>
              <th className="numero">Peças</th>
              <th>Enviado</th>
              <th>Entregar até</th>
            </tr>
          </thead>
          <tbody>
            {pedidos.length === 0 && (
              <tr>
                <td className="vazio" colSpan={6}>
                  {isPending ? "Carregando…" : "Nada pronto para separar."}
                </td>
              </tr>
            )}
            {pedidos.map((p) => {
              const outraLoja = lojaEscolhida !== undefined && p.loja.id !== lojaEscolhida;
              return (
                <tr key={p.id} className={p.urgente ? "urgente" : ""}>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={`Separar ${p.codigo}`}
                      checked={marcados.includes(p.id)}
                      disabled={outraLoja || !pode("criar")}
                      title={outraLoja ? "A carga junta pedidos de uma loja só" : ""}
                      onChange={() => alternar(p.id)}
                    />
                  </td>
                  <td>
                    <strong>{p.codigo}</strong>
                    {p.urgente && <span className="etiqueta perigo">urgente</span>}
                    <small>
                      {p.loja.sigla ?? p.loja.nome} · {p.status_rotulo}
                    </small>
                  </td>
                  <td>
                    {p.linhas.map((l) => (
                      <small key={`${l.item}-${l.produto.id}`}>
                        {l.quantidade}× {l.produto.codigo} {nomeProduto(l.produto)}
                        {TIPO_ITEM[l.tipo] && ` (${TIPO_ITEM[l.tipo]})`}
                      </small>
                    ))}
                  </td>
                  <td className="numero">{p.pecas}</td>
                  <td>{dataHora(p.enviado_em)}</td>
                  <td>{data(p.data_limite)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
