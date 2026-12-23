import { Clock, Tv } from "lucide-react";
import { NavLink, Outlet } from "react-router";

import "./pcp.css";

const ABAS = [
  { caminho: "kanban", rotulo: "Kanban" },
  { caminho: "ocs", rotulo: "Ordens de corte" },
  { caminho: "ops", rotulo: "Ordens de produção" },
  { caminho: "faccoes", rotulo: "Facções" },
  { caminho: "apontamentos", rotulo: "Apontamentos" },
  { caminho: "produtividade", rotulo: "Produtividade" },
  { caminho: "tempos", rotulo: "Tempos" },
  { caminho: "estoque", rotulo: "Estoque" },
];

/** Módulo PCP: ordens de corte e ordens de produção (o restante entra nos cards da migração). */
export function Pcp() {
  return (
    <div className="pagina-pcp">
      <div className="cabecalho-pagina">
        <div>
          <h1>PCP</h1>
          <p>Ordens de corte e de produção.</p>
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

      <nav className="abas" aria-label="PCP">
        {ABAS.map((aba) => (
          <NavLink key={aba.caminho} to={aba.caminho}>
            {aba.rotulo}
          </NavLink>
        ))}
      </nav>

      <Outlet />
    </div>
  );
}
