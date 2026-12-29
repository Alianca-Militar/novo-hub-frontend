import { NavLink, Outlet } from "react-router";

import "./cadastros.css";

/** Abas do módulo Cadastros. Cada cadastro novo da produção entra aqui e em `rotas.tsx`. */
const ABAS = [
  { caminho: "setores", rotulo: "Setores" },
  { caminho: "maquinas", rotulo: "Máquinas" },
  { caminho: "estacoes", rotulo: "Estações" },
  { caminho: "tvs", rotulo: "TVs" },
  { caminho: "horarios", rotulo: "Horários de produção" },
  { caminho: "caixas", rotulo: "Caixas" },
  { caminho: "grupos-sap", rotulo: "Grupos do SAP" },
  { caminho: "produtos", rotulo: "Produtos do SAP" },
  { caminho: "referencias", rotulo: "Referências" },
  { caminho: "tabelas", rotulo: "Tabelas auxiliares" },
  { caminho: "materias-primas", rotulo: "Matérias-primas" },
  { caminho: "partes", rotulo: "Partes da peça" },
  { caminho: "fichas", rotulo: "Fichas técnicas" },
  { caminho: "tipos-cliente", rotulo: "Tipos de cliente" },
  { caminho: "clientes", rotulo: "Clientes" },
  { caminho: "tipos-fornecedor", rotulo: "Tipos de fornecedor" },
  { caminho: "fornecedores", rotulo: "Fornecedores" },
  { caminho: "produtos-loja", rotulo: "Produtos loja" },
  { caminho: "de-para-fornecedor", rotulo: "De-para fornecedor" },
];

/** Módulo Cadastros: cadastros que o processo de produção usa. */
export function Cadastros() {
  return (
    <div className="pagina-cadastros">
      <div className="cabecalho-pagina">
        <div>
          <h1>Cadastros</h1>
          <p>Cadastros que o processo de produção usa.</p>
        </div>
      </div>

      <nav className="abas" aria-label="Cadastros">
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
