import { mensagemDeErro } from "@/shared";
import { Printer } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";

import { dataCurta, useBordados, type SituacaoBordado } from "../demandas_api";
import { FiltroLoja } from "../pedidos/pedidos";

import "../demandas.css";

/** Produção › Demandas › Bordados: pedidos com camisas bordadas ou personalizados (é o mesmo trabalho), quantas
 * peças faltam e a impressão consolidada. */
export function Bordados() {
  const [loja, setLoja] = useState("");
  const [situacao, setSituacao] = useState<SituacaoBordado>("abertos");
  const { data, error, isPending, isFetching } = useBordados(loja, situacao);
  const navegar = useNavigate();
  const t = data?.totais;

  return (
    <div className="pagina-demandas-lojas">
      <div className="numeros">
        <div className="cartao">
          <strong>{t?.pedidos ?? "—"}</strong>
          <span>Pedidos</span>
        </div>
        <div className="cartao">
          <strong>{t?.camisas ?? "—"}</strong>
          <span>Peças</span>
        </div>
        <div className="cartao positivo">
          <strong>{t?.bordadas ?? "—"}</strong>
          <span>Já feitas</span>
        </div>
        <div className={`cartao ${t?.faltando ? "alerta" : ""}`}>
          <strong>{t?.faltando ?? "—"}</strong>
          <span>Faltando</span>
        </div>
      </div>

      <div className="filtros">
        <FiltroLoja lojas={data?.lojas} valor={loja} aoMudar={setLoja} />
        <select
          aria-label="Situação"
          value={situacao}
          onChange={(e) => setSituacao(e.target.value as SituacaoBordado)}
        >
          <option value="abertos">Em aberto (falta bordar)</option>
          <option value="concluidos">Concluídos (100% bordado)</option>
          <option value="todos">Todos</option>
        </select>
        <Link to="/demandas/bordados/consolidado" className="botao botao-primario empurra">
          <Printer size={16} /> Imprimir consolidado (sala de bordado)
        </Link>
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar os bordados.")}
        </div>
      )}

      <div className={`cartao tabela-rolagem${isFetching ? " atualizando" : ""}`}>
        <table className="tabela">
          <thead>
            <tr>
              <th>Pedido</th>
              <th>Status</th>
              <th className="numero">Peças</th>
              <th className="numero">Feitas</th>
              <th className="numero">Faltando</th>
              <th>Enviado</th>
              <th>Entregar até</th>
            </tr>
          </thead>
          <tbody>
            {(data?.pedidos.length ?? 0) === 0 && (
              <tr>
                <td className="vazio" colSpan={7}>
                  {isPending ? "Carregando…" : "Nenhum pedido de bordado ou personalizado."}
                </td>
              </tr>
            )}
            {data?.pedidos.map((p) => (
              <tr
                key={p.id}
                className={`clicavel${p.urgente ? " urgente" : ""}`}
                onClick={() => navegar(`/demandas/bordados/${p.id}`)}
              >
                <td>
                  <strong>{p.codigo}</strong>
                  {p.urgente && <span className="etiqueta perigo">urgente</span>}
                  {p.tipo === "personalizado" && <span className="etiqueta destaque">personalizado</span>}
                  {p.impresso_em && <span className="etiqueta">impresso</span>}
                  <small>{p.loja.sigla ?? p.loja.nome}</small>
                </td>
                <td>{p.status_rotulo}</td>
                <td className="numero">{p.camisas}</td>
                <td className="numero">{p.bordadas || ""}</td>
                <td className="numero destaque">{p.faltando}</td>
                <td>{dataCurta(p.enviado_em)}</td>
                <td>{dataCurta(p.data_limite)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
