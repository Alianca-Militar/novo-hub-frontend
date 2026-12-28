import { mensagemDeErro } from "@/shared";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import { TabelaPedidos } from "../dashboard/dashboard";
import { useCriarPedido, usePedidos, type TipoPedido } from "../pedidos_api";

import "../lojas_paginas.css";

/**
 * Loja › Pedidos (normais: padrão e camisas bordadas), › Personalizados (só personalizados) ou › Histórico
 * (finalizados e cancelados, dos dois tipos). Em aberto e rascunhos nas duas primeiras.
 */
export function PedidosLoja({
  historico = false,
  tipo = "normal",
}: {
  historico?: boolean;
  tipo?: TipoPedido;
}) {
  const loja = Number(useParams().loja);
  const { data, error, isPending } = usePedidos(
    loja,
    historico ? "historico" : "",
    historico ? undefined : tipo,
  );
  const pode = usePermissao("lojas");
  const [criando, setCriando] = useState(false);

  return (
    <div className="pagina-loja">
      {!historico && (
        <div className="filtros">
          <p className="ajuda">
            {tipo === "personalizado"
              ? "Pedidos de produtos personalizados (nome, número, brasão…), com a personalização de cada produto."
              : "Produtos padrão e camisas bordadas. Ao enviar, reserva o que tem no estoque; o que faltar vai para a fábrica produzir."}
          </p>
          {pode("criar") && (
            <button className="botao botao-primario direita" onClick={() => setCriando(true)}>
              <Plus size={16} /> {tipo === "personalizado" ? "Novo pedido personalizado" : "Novo pedido"}
            </button>
          )}
        </div>
      )}
      {error && (
        <div className="alerta-erro">{mensagemDeErro(error, "Não foi possível carregar os pedidos.")}</div>
      )}
      <div className="cartao">
        {isPending ? (
          <p className="ajuda">Carregando…</p>
        ) : (
          <TabelaPedidos pedidos={data ?? []} loja={loja} />
        )}
      </div>
      {criando && <JanelaNovo loja={loja} tipo={tipo} aoFechar={() => setCriando(false)} />}
    </div>
  );
}

function JanelaNovo({ loja, tipo, aoFechar }: { loja: number; tipo: TipoPedido; aoFechar: () => void }) {
  const [urgente, setUrgente] = useState(false);
  const [dataLimite, setDataLimite] = useState("");
  const [observacao, setObservacao] = useState("");
  const criar = useCriarPedido();
  const navegar = useNavigate();
  return (
    <JanelaFormulario
      aberta
      titulo={tipo === "personalizado" ? "Novo pedido personalizado" : "Novo pedido"}
      textoSalvar="Criar e pôr os itens"
      processando={criar.isPending}
      erro={criar.error ? mensagemDeErro(criar.error) : null}
      aoFechar={aoFechar}
      aoSalvar={() =>
        criar.mutate(
          { loja, tipo, urgente, data_limite: dataLimite || null, observacao },
          { onSuccess: (p) => navegar(`/lojas/${loja}/pedidos/${p.id}`) },
        )
      }
    >
      <div className="campo">
        <label htmlFor="data-limite">Entregar até (opcional)</label>
        <input
          id="data-limite"
          type="date"
          value={dataLimite}
          onChange={(e) => setDataLimite(e.target.value)}
        />
      </div>
      <div className="campo">
        <label htmlFor="obs-pedido">Observação</label>
        <input
          id="obs-pedido"
          maxLength={500}
          value={observacao}
          onChange={(e) => setObservacao(e.target.value)}
        />
      </div>
      <label className="campo-check">
        <input type="checkbox" checked={urgente} onChange={(e) => setUrgente(e.target.checked)} />
        Urgente
      </label>
    </JanelaFormulario>
  );
}
