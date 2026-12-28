import { NavLink } from "react-router";

import "./abas.css";

export interface Aba {
  caminho: string;
  rotulo: string;
}

/** Abas de um (sub)módulo: cada aba é uma rota filha (NavLink relativo). */
export function Abas({ abas, rotulo }: { abas: Aba[]; rotulo: string }) {
  return (
    <nav className="abas-modulo" aria-label={rotulo}>
      {abas.map((aba) => (
        <NavLink key={aba.caminho} to={aba.caminho}>
          {aba.rotulo}
        </NavLink>
      ))}
    </nav>
  );
}
