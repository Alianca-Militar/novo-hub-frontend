import type { Usuario } from "@hub/shared";
import { NavLink } from "react-router";

import { secoesVisiveis } from "./itens";
import "./menu.css";

export function Menu({ usuario }: { usuario: Usuario }) {
  return (
    <aside className="menu-lateral">
      <div className="marca">
        <span className="logo">GA</span>
        <span>HUB Aliança</span>
      </div>

      <nav>
        {secoesVisiveis(usuario).map((secao, indice) => (
          <div className="secao" key={secao.titulo ?? indice}>
            {secao.titulo && <span className="titulo-secao">{secao.titulo}</span>}
            {secao.itens.map(({ caminho, rotulo, icone: Icone }) => (
              <NavLink key={caminho} to={caminho} end={caminho === "/"}>
                <Icone size={18} />
                {rotulo}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
    </aside>
  );
}
