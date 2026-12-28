import { mensagemDeErro } from "@/shared";
import { ArrowLeft, Printer } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { dataHora } from "@/pages/pcp/ordens_producao/ordens_producao_api";

import { dataCurta, nomeProduto, porBase, useBordado, useMarcarCamisa } from "../demandas_api";

import "../demandas.css";

/** Produção › Demandas › Bordados › pedido: as camisas, marcar como bordada e imprimir a lista. */
export function BordadoPedido() {
  const id = Number(useParams().id);
  const { data, error } = useBordado(id);
  const marcar = useMarcarCamisa();
  const pode = usePermissao("demandas");
  const [aviso, setAviso] = useState<string | null>(null);

  if (error) return <div className="alerta-erro">{mensagemDeErro(error, "Não foi possível carregar.")}</div>;
  if (!data) return <p className="ajuda">Carregando…</p>;
  const camisas = data.itens.flatMap((i) => i.camisas);
  const reservada = data.itens.reduce((s, i) => s + i.reservada, 0);

  return (
    <div className="pagina-demandas-lojas">
      <div className="cabecalho-bordado">
        <Link to="/demandas/bordados" className="botao-link">
          <ArrowLeft size={16} /> Voltar
        </Link>
        <h2>
          Camisas bordadas — {data.codigo}
          {data.urgente && <span className="etiqueta perigo">urgente</span>}
        </h2>
        <Link to={`/demandas/bordados/${id}/imprimir`} className="botao botao-primario empurra">
          <Printer size={16} /> Imprimir lista
        </Link>
      </div>

      {data.impresso_em && (
        <div className="alerta-aviso">
          Já impresso em {dataHora(data.impresso_em)}
          {data.impresso_por ? ` por ${data.impresso_por}` : ""}.
        </div>
      )}
      {aviso && <div className="alerta-aviso">{aviso}</div>}
      {marcar.error && <div className="alerta-erro">{mensagemDeErro(marcar.error)}</div>}

      <dl className="cartao dados-pedido">
        <div>
          <dt>Loja</dt>
          <dd>{data.loja.nome}</dd>
        </div>
        <div>
          <dt>Quem pediu</dt>
          <dd>{data.criado_por ?? "—"}</dd>
        </div>
        <div>
          <dt>Enviado</dt>
          <dd>{dataCurta(data.enviado_em)}</dd>
        </div>
        <div>
          <dt>Entregar até</dt>
          <dd>{dataCurta(data.data_limite)}</dd>
        </div>
        <div>
          <dt>Bordadas</dt>
          <dd>
            {data.bordadas} de {data.camisas}
          </dd>
        </div>
        <div>
          <dt>Camisa base reservada</dt>
          <dd className={reservada < data.camisas ? "falta" : ""}>
            {reservada} de {data.camisas}
          </dd>
        </div>
        {data.observacao && (
          <div className="largo">
            <dt>Observação</dt>
            <dd>{data.observacao}</dd>
          </div>
        )}
      </dl>

      {porBase(camisas).map((grupo) => {
        const base = grupo[0].produto_base;
        return (
          <section key={base.id} className="cartao tabela-rolagem">
            <h3 className="titulo-base">
              {base.codigo} · {nomeProduto(base)}
              <small>{grupo.reduce((s, c) => s + c.quantidade, 0)} camisas</small>
            </h3>
            <table className="tabela">
              <thead>
                <tr>
                  <th>Bordada</th>
                  <th>Texto do bordado</th>
                  <th className="numero">Qtd.</th>
                  <th>Observação</th>
                  <th>Quem bordou</th>
                </tr>
              </thead>
              <tbody>
                {grupo.map((c) => (
                  <tr key={c.id} className={c.bordada ? "feita" : ""}>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`Bordada: ${c.texto}`}
                        checked={c.bordada}
                        disabled={!pode("editar") || marcar.isPending}
                        onChange={(e) =>
                          marcar.mutate(
                            { camisa: c.id, bordada: e.target.checked },
                            { onSuccess: (r) => setAviso(r.aviso ?? null) },
                          )
                        }
                      />
                    </td>
                    <td className="texto-bordado">{c.texto}</td>
                    <td className="numero">{c.quantidade}</td>
                    <td>{c.observacao}</td>
                    <td>{c.bordada ? `${c.bordada_por ?? ""} · ${dataHora(c.bordada_em)}` : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        );
      })}
    </div>
  );
}
