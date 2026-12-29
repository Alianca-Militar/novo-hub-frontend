import { mensagemDeErro } from "@/shared";
import { ArrowLeft, Printer } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { dataHora } from "@/pages/pcp/ordens_producao/ordens_producao_api";

import { dataCurta, linhasBordado, nomeProduto, porBase, useBordado, useMarcarFeito } from "../demandas_api";

import "../demandas.css";

/** Produção › Demandas › Bordados › pedido: camisas bordadas e personalizados, marcar como feito e imprimir. */
export function BordadoPedido() {
  const id = Number(useParams().id);
  const { data, error } = useBordado(id);
  const marcar = useMarcarFeito();
  const pode = usePermissao("demandas");
  const [aviso, setAviso] = useState<string | null>(null);

  if (error) return <div className="alerta-erro">{mensagemDeErro(error, "Não foi possível carregar.")}</div>;
  if (!data) return <p className="ajuda">Carregando…</p>;
  const linhas = linhasBordado(data);
  const reservada = data.itens.reduce((s, i) => s + i.reservada, 0);

  return (
    <div className="pagina-demandas-lojas">
      <div className="cabecalho-bordado">
        <Link to="/demandas/bordados" className="botao-link">
          <ArrowLeft size={16} /> Voltar
        </Link>
        <h2>
          Bordados — {data.codigo}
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
          <dt>Feitas</dt>
          <dd>
            {data.bordadas} de {data.camisas}
            {data.camisas > 0 && ` (${Math.round((100 * data.bordadas) / data.camisas)}%)`}
          </dd>
        </div>
        <div>
          <dt>Peças reservadas</dt>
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

      {porBase(linhas).map((grupo) => {
        const base = grupo[0].produto;
        return (
          <section key={base.id} className="cartao tabela-rolagem">
            <h3 className="titulo-base">
              {base.codigo} · {nomeProduto(base)}
              <small>{grupo.reduce((s, c) => s + c.quantidade, 0)} peças</small>
            </h3>
            <table className="tabela">
              <thead>
                <tr>
                  <th>Feito</th>
                  <th>Bordado / personalização</th>
                  <th className="numero">Qtd.</th>
                  <th>Observação</th>
                  <th>Quem fez</th>
                </tr>
              </thead>
              <tbody>
                {grupo.map((c) => (
                  <tr key={c.chave} className={c.feito ? "feita" : ""}>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`Feito: ${c.texto}`}
                        checked={c.feito}
                        disabled={!pode("editar") || marcar.isPending}
                        onChange={(e) =>
                          marcar.mutate(
                            { linha: c, feito: e.target.checked },
                            { onSuccess: (r) => setAviso(r.aviso ?? null) },
                          )
                        }
                      />
                    </td>
                    <td className="texto-bordado">
                      {c.texto}
                      {c.personalizado && <span className="etiqueta destaque">personalizado</span>}
                    </td>
                    <td className="numero">{c.quantidade}</td>
                    <td>{c.observacao}</td>
                    <td>{c.feito ? `${c.feito_por ?? ""} · ${dataHora(c.feito_em)}` : ""}</td>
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
