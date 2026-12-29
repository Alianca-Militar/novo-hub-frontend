import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { mensagemDeErro } from "@/shared";
import { Check, X } from "lucide-react";
import { useState } from "react";
import { Outlet, useParams } from "react-router";

import { api } from "@/api";
import { usePermissao } from "@/auth/use_permissao";
import { Abas } from "@/components/abas/abas";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import { reais, type DetalheSC, type ResumoSC } from "@/pages/lojas/compras/compras_api";
import { TabelaSC } from "@/pages/lojas/compras/compras";
import { DetalheSolicitacao } from "@/pages/lojas/compras/solicitacao";

import "@/pages/lojas/compras/compras.css";
import "@/pages/lojas/lojas_paginas.css";

const ABAS = [{ caminho: "compras", rotulo: "Solicitações de compra" }];
const CHAVE = ["aprovacoes", "compras"] as const;

/** Módulo Aprovações: o que precisa de aprovação de um administrador. */
export function Aprovacoes() {
  return (
    <div>
      <div className="cabecalho-pagina">
        <div>
          <h1>Aprovações</h1>
          <p>O que ficou pendente de aprovação (fora das regras automáticas de Admin › Configurações).</p>
        </div>
      </div>
      <Abas abas={ABAS} rotulo="Aprovações" />
      <Outlet />
    </div>
  );
}

interface ListaAprovacao {
  solicitacoes: ResumoSC[];
  pendentes: number;
  automaticas_mes: string;
  teto_mensal: string;
  limite_automatica: string;
  automatica: boolean;
}

/** Aprovações › Solicitações de compra: as pendentes (ou outras, pelo filtro) de todas as lojas. */
export function AprovacaoCompras() {
  const [status, setStatus] = useState("pendente");
  const { data, error, isPending } = useQuery({
    queryKey: [...CHAVE, status],
    queryFn: ({ signal }) =>
      api.get<ListaAprovacao>(`/lojas/aprovacao-compras/?status=${status}`, { sinal: signal }),
  });
  return (
    <div className="pagina-loja pagina-compras">
      <div className="filtros">
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="pendente">Pendentes de aprovação</option>
          <option value="aprovada">Aprovadas</option>
          <option value="reprovada">Reprovadas</option>
          <option value="cancelada">Canceladas</option>
          <option value="todas">Todas</option>
        </select>
        {data && (
          <p className="ajuda direita">
            {data.pendentes} pendente(s) · automáticas no mês: {reais(data.automaticas_mes)} de{" "}
            {reais(data.teto_mensal)} · limite por SC {reais(data.limite_automatica)}
            {!data.automatica && " · aprovação automática desligada"}
          </p>
        )}
      </div>
      {error && <div className="alerta-erro">{mensagemDeErro(error, "Não foi possível carregar.")}</div>}
      <div className="cartao tabela-rolagem">
        <TabelaSC
          lista={data?.solicitacoes ?? []}
          carregando={isPending}
          mostrarLoja
          link={(sc) => `/aprovacoes/compras/${sc.id}`}
        />
      </div>
    </div>
  );
}

/** Aprovações › solicitação de compra: aprovar ou reprovar (com motivo). */
export function AprovacaoCompra() {
  const id = Number(useParams().id);
  const cliente = useQueryClient();
  const { data, error } = useQuery({
    queryKey: [...CHAVE, "sc", id],
    queryFn: ({ signal }) => api.get<DetalheSC>(`/lojas/aprovacao-compras/${id}/`, { sinal: signal }),
  });
  const decidir = useMutation({
    mutationFn: ({ aprovar, motivo }: { aprovar: boolean; motivo?: string }) =>
      api.post<DetalheSC>(`/lojas/aprovacao-compras/${id}/${aprovar ? "aprovar" : "reprovar"}/`, { motivo }),
    onSuccess: (sc) => {
      cliente.setQueryData([...CHAVE, "sc", id], sc);
      void cliente.invalidateQueries({ queryKey: CHAVE });
      setReprovando(false);
    },
  });
  const pode = usePermissao("aprovacoes");
  const [reprovando, setReprovando] = useState(false);
  const [motivo, setMotivo] = useState("");

  if (error) return <div className="alerta-erro">{mensagemDeErro(error, "Não foi possível carregar.")}</div>;
  if (!data) return <p className="ajuda">Carregando…</p>;
  return (
    <DetalheSolicitacao
      sc={data}
      voltar="/aprovacoes/compras"
      acoes={
        data.status === "pendente" &&
        pode("aprovar") && (
          <>
            <button className="botao botao-secundario" onClick={() => setReprovando(true)}>
              <X size={16} /> Reprovar
            </button>
            <button
              className="botao botao-primario"
              disabled={decidir.isPending}
              onClick={() => decidir.mutate({ aprovar: true })}
            >
              <Check size={16} /> Aprovar
            </button>
          </>
        )
      }
    >
      {decidir.error && !reprovando && <div className="alerta-erro">{mensagemDeErro(decidir.error)}</div>}
      <JanelaFormulario
        aberta={reprovando}
        titulo={`Reprovar ${data.codigo}`}
        textoSalvar="Reprovar"
        processando={decidir.isPending}
        erro={decidir.error ? mensagemDeErro(decidir.error) : null}
        aoFechar={() => setReprovando(false)}
        aoSalvar={() => decidir.mutate({ aprovar: false, motivo })}
      >
        <div className="campo">
          <label htmlFor="motivo-reprovacao">Motivo *</label>
          <textarea
            id="motivo-reprovacao"
            rows={3}
            maxLength={300}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />
        </div>
      </JanelaFormulario>
    </DetalheSolicitacao>
  );
}
