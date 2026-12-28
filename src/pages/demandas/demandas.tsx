import { Outlet } from "react-router";

import { Abas } from "@/components/abas/abas";

const ABAS = [
  { caminho: "demandas", rotulo: "Demandas" },
  { caminho: "bordados", rotulo: "Bordados" },
  { caminho: "relatorios", rotulo: "Relatórios" },
];

/** Produção › Demandas: o que precisa ser produzido (pedidos das lojas, bordados e necessidade de estoque). */
export function Demandas() {
  return (
    <div className="pagina-demandas">
      <div className="cabecalho-pagina">
        <div>
          <h1>Demandas</h1>
          <p>O que precisa ser produzido: pedidos das lojas, bordados e reposição do estoque.</p>
        </div>
      </div>
      <Abas abas={ABAS} rotulo="Demandas" />
      <Outlet />
    </div>
  );
}
