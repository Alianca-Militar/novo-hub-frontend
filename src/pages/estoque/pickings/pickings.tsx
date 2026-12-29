import { mensagemDeErro } from "@/shared";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import { CLASSE_NF, dataHora, useCriarPicking, usePickings } from "../estoque_api";

const CLASSE = { aberto: "destaque", concluido: "sucesso", cancelado: "neutra" } as const;

/** Estoque → Pickings: separação avulsa e as cargas das lojas (geradas em Separar pedidos). */
export function Pickings() {
  const [status, setStatus] = useState("aberto");
  const [tipo, setTipo] = useState("");
  const [criando, setCriando] = useState(false);
  const { data, error, isPending } = usePickings(status, tipo);
  const pode = usePermissao("estoque");

  return (
    <div>
      <div className="filtros">
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="aberto">Abertos</option>
          <option value="concluido">Concluídos</option>
          <option value="cancelado">Cancelados</option>
          <option value="">Todos</option>
        </select>
        <select aria-label="Tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="">Avulsos e cargas</option>
          <option value="lojas">Cargas das lojas</option>
          <option value="avulsos">Avulsos</option>
        </select>
        <p className="ajuda">Enquanto aberto, as peças ficam reservadas. No coletor: Expedição › Picking.</p>
        {pode("criar") && (
          <button className="botao botao-primario direita" onClick={() => setCriando(true)}>
            <Plus size={16} /> Novo picking
          </button>
        )}
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar os pickings.")}
        </div>
      )}

      <div className="cartao tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>Picking</th>
              <th>Destino</th>
              <th>Status</th>
              <th className="numero">Bipadas / peças</th>
              <th>Criado</th>
              <th>Concluído / cancelado</th>
            </tr>
          </thead>
          <tbody>
            {isPending && (
              <tr>
                <td className="vazio" colSpan={6}>
                  Carregando…
                </td>
              </tr>
            )}
            {data?.length === 0 && (
              <tr>
                <td className="vazio" colSpan={6}>
                  Nenhum picking.
                </td>
              </tr>
            )}
            {data?.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link to={`/estoque/pickings/${p.id}`}>{p.codigo}</Link>
                  {p.observacao && <small>{p.observacao}</small>}
                </td>
                <td>
                  {p.destino || "—"}
                  {p.loja && <small>carga da loja</small>}
                </td>
                <td>
                  <span className={`etiqueta ${CLASSE[p.status]}`}>{p.status_rotulo}</span>
                  {p.nf_status && (
                    <span className={`etiqueta ${CLASSE_NF[p.nf_status]}`}>{p.nf_status_rotulo}</span>
                  )}
                  {p.manual && <small>sem bipar</small>}
                </td>
                <td className="numero">
                  {p.bipadas} / {p.pecas}
                </td>
                <td>
                  {dataHora(p.criado_em)}
                  <small>{p.criado_por}</small>
                </td>
                <td>
                  {p.concluido_em ? dataHora(p.concluido_em) : "—"}
                  <small>{p.concluido_por}</small>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <JanelaNovo aberta={criando} aoFechar={() => setCriando(false)} />
    </div>
  );
}

function JanelaNovo({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const [destino, setDestino] = useState("");
  const [observacao, setObservacao] = useState("");
  const criar = useCriarPicking();
  const navegar = useNavigate();

  function fechar() {
    setDestino("");
    setObservacao("");
    criar.reset();
    aoFechar();
  }

  return (
    <JanelaFormulario
      aberta={aberta}
      titulo="Novo picking"
      textoSalvar="Criar e pôr os itens"
      processando={criar.isPending}
      erro={criar.error ? mensagemDeErro(criar.error) : null}
      aoSalvar={() =>
        criar.mutate({ destino, observacao }, { onSuccess: (p) => navegar(`/estoque/pickings/${p.id}`) })
      }
      aoFechar={fechar}
    >
      <div className="campo">
        <label htmlFor="destino">Destino</label>
        <input
          id="destino"
          maxLength={120}
          placeholder="Loja, cliente, transportadora…"
          value={destino}
          onChange={(e) => setDestino(e.target.value)}
        />
      </div>
      <div className="campo">
        <label htmlFor="obs-picking">Observação</label>
        <input
          id="obs-picking"
          maxLength={300}
          value={observacao}
          onChange={(e) => setObservacao(e.target.value)}
        />
      </div>
    </JanelaFormulario>
  );
}
