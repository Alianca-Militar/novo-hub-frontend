import { Outlet } from "react-router";

import { Abas } from "@/components/abas/abas";

import "./financeiro.css";

const ABAS = [{ caminho: "nf", rotulo: "NF pendentes" }];

/** Módulo Financeiro: por enquanto a fila de NF das cargas das lojas. */
export function Financeiro() {
  return (
    <div className="pagina-financeiro">
      <div className="cabecalho-pagina">
        <div>
          <h1>Financeiro</h1>
          <p>As cargas das lojas conferidas no Estoque esperando a emissão da NF.</p>
        </div>
      </div>
      <Abas abas={ABAS} rotulo="Financeiro" />
      <Outlet />
    </div>
  );
}
