import { Clock, Tv } from "lucide-react";
import { Outlet } from "react-router";

import { Abas } from "@/components/abas/abas";

import "./pcp.css";

const ABAS = [
  { caminho: "dashboard", rotulo: "Dashboard" },
  { caminho: "kanban", rotulo: "Kanban" },
  { caminho: "ocs", rotulo: "Ordens de corte" },
  { caminho: "ops", rotulo: "Ordens de produção" },
  { caminho: "apontamentos", rotulo: "Apontamentos" },
  { caminho: "produtividade", rotulo: "Produtividade" },
  { caminho: "tempos", rotulo: "Tempos" },
];

/** Produção › PCP: kanban, ordens de corte e de produção, apontamentos e indicadores. */
export function Pcp() {
  return (
    <div className="pagina-pcp">
      <div className="cabecalho-pagina">
        <div>
          <h1>PCP</h1>
          <p>Kanban, ordens de corte e de produção, apontamentos e indicadores.</p>
        </div>
        <div className="botoes-tv">
          <a href="/tv/kanban" target="_blank" rel="noreferrer" className="botao botao-secundario">
            <Tv size={16} />
            TV do kanban
          </a>
          <a href="/tv/producao" target="_blank" rel="noreferrer" className="botao botao-secundario">
            <Clock size={16} />
            TV da produção
          </a>
        </div>
      </div>

      <Abas abas={ABAS} rotulo="PCP" />

      <Outlet />
    </div>
  );
}
