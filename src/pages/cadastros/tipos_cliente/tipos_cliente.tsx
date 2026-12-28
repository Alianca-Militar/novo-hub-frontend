import { mensagemDeErro } from "@/shared";
import { RefreshCw } from "lucide-react";
import { useState } from "react";

import { usePermissao } from "@/auth/use_permissao";

import {
  useAtualizarTiposCliente,
  useSalvarTiposCliente,
  useTiposCliente,
  type TipoCliente,
} from "../clientes/clientes_api";

import "../grupos_sap/grupos_sap.css";

/** Cadastros › Tipos de cliente: de quais grupos de clientes do SAP o HUB traz os clientes. */
export function TiposCliente() {
  const { data: tipos, isPending, error } = useTiposCliente();
  if (isPending) return <p className="carregando-tela">Carregando…</p>;
  if (error || !tipos) {
    return (
      <div className="alerta-erro" role="alert">
        {mensagemDeErro(error, "Não foi possível carregar os tipos de cliente.")}
      </div>
    );
  }
  const versao = tipos.map((t) => `${t.codigo}:${t.trazer}`).join("|");
  return <Lista key={versao} tipos={tipos} />;
}

function Lista({ tipos }: { tipos: TipoCliente[] }) {
  const podeEditar = usePermissao("cadastros")("editar");
  const salvar = useSalvarTiposCliente();
  const atualizar = useAtualizarTiposCliente();
  const [trazer, setTrazer] = useState<Record<number, boolean>>(() =>
    Object.fromEntries(tipos.map((t) => [t.codigo, t.trazer])),
  );
  const mudados = tipos.filter((t) => trazer[t.codigo] !== t.trazer);
  const erro = salvar.error ?? atualizar.error;

  return (
    <div className="pagina-grupos-sap">
      <div className="topo">
        <p>
          Escolha de quais grupos de clientes do SAP (Consumidor final, Pessoa física, Privados - LP/LR…) o
          HUB traz os clientes. Eles aparecem em <strong>Clientes</strong> e são atualizados a cada 15
          minutos. Grupo novo no SAP entra como "Não trazer".
        </p>
        {podeEditar && (
          <button
            type="button"
            className="botao botao-secundario botao-pequeno"
            disabled={atualizar.isPending}
            onClick={() => atualizar.mutate()}
          >
            <RefreshCw size={14} className={atualizar.isPending ? "girando" : ""} />
            Buscar grupos no SAP
          </button>
        )}
      </div>

      {erro && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(erro)}
        </div>
      )}

      <div className="cartao tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th className="numero">Cód.</th>
              <th>Grupo no SAP</th>
              <th>Trazer</th>
              <th className="numero">Clientes no HUB</th>
            </tr>
          </thead>
          <tbody>
            {tipos.length === 0 && (
              <tr>
                <td className="vazio" colSpan={4}>
                  Nenhum grupo ainda. Clique em <strong>Buscar grupos no SAP</strong>.
                </td>
              </tr>
            )}
            {tipos.map((t) => (
              <tr key={t.codigo} className={trazer[t.codigo] !== t.trazer ? "mudado" : ""}>
                <td className="numero codigo">{t.codigo}</td>
                <td>{t.nome}</td>
                <td>
                  <label className="campo-check">
                    <input
                      type="checkbox"
                      checked={trazer[t.codigo]}
                      disabled={!podeEditar}
                      onChange={(e) => setTrazer((atual) => ({ ...atual, [t.codigo]: e.target.checked }))}
                    />
                    {trazer[t.codigo] ? "Trazer" : "Não trazer"}
                  </label>
                </td>
                <td className="numero">{t.clientes || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {podeEditar && (
        <div className="barra-salvar cartao">
          <span className="estado">
            {mudados.length > 0
              ? `${mudados.length} ${mudados.length === 1 ? "grupo alterado" : "grupos alterados"}, não salvo`
              : salvar.isSuccess
                ? "Salvo. Os clientes dos grupos novos chegam em instantes."
                : "Nada alterado"}
          </span>
          <button
            type="button"
            className="botao botao-primario"
            disabled={mudados.length === 0 || salvar.isPending}
            onClick={() =>
              salvar.mutate(Object.fromEntries(mudados.map((t) => [t.codigo, trazer[t.codigo]])))
            }
          >
            {salvar.isPending ? "Salvando…" : "Salvar"}
          </button>
        </div>
      )}
    </div>
  );
}
