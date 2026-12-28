import { Outlet } from "react-router";

import { Abas } from "@/components/abas/abas";

const ABAS = [
  { caminho: "dashboard", rotulo: "Dashboard" },
  { caminho: "envios", rotulo: "Envios" },
  { caminho: "pagamento", rotulo: "Pagamento" },
  { caminho: "faccionistas", rotulo: "Faccionistas" },
  { caminho: "precos", rotulo: "Tabela de preços" },
];

/** Produção › Outsourcing: dashboard, envios, pagamento, faccionistas e tabela de preços das facções. */
export function Outsourcing() {
  return (
    <div className="pagina-outsourcing">
      <div className="cabecalho-pagina">
        <div>
          <h1>Outsourcing</h1>
          <p>Dashboard das facções, envios, pagamento, faccionistas e tabela de preços.</p>
        </div>
      </div>
      <Abas abas={ABAS} rotulo="Outsourcing" />
      <Outlet />
    </div>
  );
}
