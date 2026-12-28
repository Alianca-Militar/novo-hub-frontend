import { errosDosCampos, mensagemDeErro } from "@/shared";
import { ArrowLeft, Scale } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import {
  CLASSE_STATUS,
  dataHora,
  nomeProduto,
  useAjustar,
  useProdutoEstoque,
  useSalvarLimites,
  type DetalheProduto,
} from "../estoque_api";
import { LinhaMovimento } from "../movimentos/movimentos";

/** Estoque → SKU: situação, limites (mínimo/crítico), ajuste de saldo e o livro do SKU. */
export function ProdutoEstoque() {
  const id = Number(useParams().id);
  const { data, error } = useProdutoEstoque(id);
  const pode = usePermissao("estoque");
  const [ajustando, setAjustando] = useState(false);

  if (error) {
    return (
      <div className="pagina-estoque-detalhe">
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar o produto.")}
        </div>
      </div>
    );
  }
  if (!data) return <div className="carregando-tela">Carregando…</div>;

  return (
    <div className="pagina-estoque-detalhe">
      <Link to="/estoque/produtos" className="voltar">
        <ArrowLeft size={16} /> Produto acabado
      </Link>
      <div className="cabecalho-pagina">
        <div>
          <h1>
            {data.codigo}{" "}
            <span className={`etiqueta ${CLASSE_STATUS[data.status]}`}>{data.status_rotulo}</span>
          </h1>
          <p>
            {data.referencia} · {nomeProduto(data)} {data.ean && `· EAN ${data.ean}`}
          </p>
        </div>
        {pode("aprovar") && (
          <button className="botao botao-primario" onClick={() => setAjustando(true)}>
            <Scale size={16} /> Ajustar saldo
          </button>
        )}
      </div>

      <section className="cartao bloco">
        <div className="numeros">
          <div>
            <span>Saldo</span>
            <strong>{data.saldo}</strong>
          </div>
          <div>
            <span>Reservado (pickings)</span>
            <strong>{data.reservado}</strong>
          </div>
          <div>
            <span>Disponível</span>
            <strong>{data.disponivel}</strong>
          </div>
          <div>
            <span>Em produção</span>
            <strong>{data.em_producao}</strong>
          </div>
          <div>
            <span>Na facção</span>
            <strong>{data.em_faccao}</strong>
          </div>
          <div>
            <span>Cobertura</span>
            <strong>{data.cobertura}</strong>
          </div>
        </div>
        <p className="ajuda">
          Cobertura = saldo + em produção + na facção. Abaixo do crítico: Crítico; abaixo do mínimo: Atenção.
          Último inventário: {data.ultimo_inventario_em ? dataHora(data.ultimo_inventario_em) : "nunca"}.
        </p>
      </section>

      <Limites
        key={`${data.minimo}-${data.critico}-${data.observacoes}`}
        produto={data}
        podeEditar={pode("editar")}
      />

      {data.reservas.length > 0 && (
        <section className="cartao bloco">
          <h2>Reservado em pickings abertos</h2>
          <ul>
            {data.reservas.map((r) => (
              <li key={r.picking_id}>
                <Link to={`/estoque/pickings/${r.picking_id}`}>{r.picking}</Link>{" "}
                {r.destino && `· ${r.destino}`} · {r.quantidade} peças
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="cartao bloco">
        <h2>Últimas movimentações</h2>
        <div className="tabela-rolagem">
          <table className="tabela">
            <thead>
              <tr>
                <th>Data</th>
                <th>Tipo</th>
                <th>Documento</th>
                <th className="numero">Qtd.</th>
                <th className="numero">Saldo depois</th>
                <th>Observação</th>
                <th>Usuário</th>
              </tr>
            </thead>
            <tbody>
              {data.movimentos.length === 0 && (
                <tr>
                  <td className="vazio" colSpan={7}>
                    Nenhuma movimentação ainda.
                  </td>
                </tr>
              )}
              {data.movimentos.map((m) => (
                <LinhaMovimento key={m.id} movimento={m} semProduto />
              ))}
            </tbody>
          </table>
        </div>
        <Link to={`/estoque/movimentos?produto=${data.id}`}>Ver todas as movimentações deste SKU</Link>
      </section>

      <JanelaAjuste produto={data} aberta={ajustando} aoFechar={() => setAjustando(false)} />
    </div>
  );
}

function Limites({ produto, podeEditar }: { produto: DetalheProduto; podeEditar: boolean }) {
  const [minimo, setMinimo] = useState(String(produto.minimo));
  const [critico, setCritico] = useState(String(produto.critico));
  const [observacoes, setObservacoes] = useState(produto.observacoes);
  const salvar = useSalvarLimites(produto.id);
  const mudou =
    minimo !== String(produto.minimo) ||
    critico !== String(produto.critico) ||
    observacoes !== produto.observacoes;

  return (
    <section className="cartao bloco">
      <h2>Mínimo e crítico</h2>
      {salvar.error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(salvar.error)}
        </div>
      )}
      <div className="filtros">
        <div className="campo">
          <label htmlFor="minimo">Estoque mínimo</label>
          <input
            id="minimo"
            type="number"
            min={0}
            value={minimo}
            disabled={!podeEditar}
            onChange={(e) => setMinimo(e.target.value)}
          />
        </div>
        <div className="campo">
          <label htmlFor="critico">Estoque crítico</label>
          <input
            id="critico"
            type="number"
            min={0}
            value={critico}
            disabled={!podeEditar}
            onChange={(e) => setCritico(e.target.value)}
          />
        </div>
        <div className="campo" style={{ flex: 1, minWidth: 220 }}>
          <label htmlFor="observacoes">Observações</label>
          <input
            id="observacoes"
            maxLength={300}
            value={observacoes}
            disabled={!podeEditar}
            onChange={(e) => setObservacoes(e.target.value)}
          />
        </div>
        {podeEditar && (
          <button
            className="botao botao-secundario"
            disabled={!mudou || salvar.isPending}
            onClick={() =>
              salvar.mutate({ minimo: Number(minimo) || 0, critico: Number(critico) || 0, observacoes })
            }
          >
            Salvar
          </button>
        )}
      </div>
    </section>
  );
}

function JanelaAjuste({
  produto,
  aberta,
  aoFechar,
}: {
  produto: DetalheProduto;
  aberta: boolean;
  aoFechar: () => void;
}) {
  const [contado, setContado] = useState("");
  const [motivo, setMotivo] = useState("");
  const ajustar = useAjustar(produto.id);
  const erros = errosDosCampos(ajustar.error);
  const diferenca = contado === "" ? null : Number(contado) - produto.saldo;

  function fechar() {
    setContado("");
    setMotivo("");
    ajustar.reset();
    aoFechar();
  }

  return (
    <JanelaFormulario
      aberta={aberta}
      titulo={`Ajustar saldo de ${produto.codigo}`}
      textoSalvar="Ajustar"
      processando={ajustar.isPending}
      erro={ajustar.error && !Object.keys(erros).length ? mensagemDeErro(ajustar.error) : null}
      aoSalvar={() => ajustar.mutate({ contado: Number(contado), motivo }, { onSuccess: fechar })}
      aoFechar={fechar}
    >
      <p className="ajuda">
        Saldo no sistema: <strong>{produto.saldo}</strong>. Informe quanto tem de verdade; o sistema grava a
        diferença.
      </p>
      <div className="campo">
        <label htmlFor="contado">Quantidade contada</label>
        <input
          id="contado"
          type="number"
          min={0}
          value={contado}
          onChange={(e) => setContado(e.target.value)}
          aria-invalid={!!erros.contado}
        />
        {diferenca !== null && !Number.isNaN(diferenca) && (
          <span className="ajuda">
            Diferença: {diferenca > 0 ? "+" : ""}
            {diferenca}
          </span>
        )}
        {erros.contado && <span className="erro-campo">{erros.contado}</span>}
      </div>
      <div className="campo">
        <label htmlFor="motivo">Motivo (obrigatório)</label>
        <input
          id="motivo"
          maxLength={300}
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          aria-invalid={!!erros.motivo}
        />
        {erros.motivo && <span className="erro-campo">{erros.motivo}</span>}
      </div>
    </JanelaFormulario>
  );
}
