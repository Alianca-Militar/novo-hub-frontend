import { NavLink, Outlet } from "react-router";

import "./estoque.css";

const ABAS = [
  { caminho: "produtos", rotulo: "Produto acabado" },
  { caminho: "movimentos", rotulo: "Movimentações" },
  { caminho: "inventarios", rotulo: "Inventários" },
  { caminho: "separar", rotulo: "Separar pedidos" },
  { caminho: "pickings", rotulo: "Pickings" },
  { caminho: "sugestoes", rotulo: "Sugestões de mínimo" },
];

/** Módulo Estoque: saldo de produto acabado, livro de movimentações, inventário e picking. */
export function Estoque() {
  return (
    <div className="pagina-estoque">
      <div className="cabecalho-pagina">
        <div>
          <h1>Estoque</h1>
          <p>
            Produto acabado: entra pela Expedição, sai pelo picking (avulso ou carga das lojas) e é acertado
            por inventário.
          </p>
        </div>
      </div>

      <nav className="abas" aria-label="Estoque">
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
