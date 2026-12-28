import { Outlet } from "react-router";

import { Abas } from "@/components/abas/abas";

const ABAS = [
  { caminho: "envios", rotulo: "Envios" },
  { caminho: "pagamento", rotulo: "Pagamento" },
];

/** Produção › Outsourcing: envios para as facções e pagamento. */
export function Outsourcing() {
  return (
    <div className="pagina-outsourcing">
      <div className="cabecalho-pagina">
        <div>
          <h1>Outsourcing</h1>
          <p>Envios de pacotes para as facções e o pagamento das peças boas.</p>
        </div>
      </div>
      <Abas abas={ABAS} rotulo="Outsourcing" />
      <Outlet />
    </div>
  );
}
