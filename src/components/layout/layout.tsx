import { Outlet } from "react-router";

import { useSessao } from "@/auth/use_sessao";
import { Header } from "@/components/header/header";
import { Menu } from "@/components/menu/menu";

import "./layout.css";

/** Estrutura das telas logadas: menu lateral, barra superior e o conteúdo da página. */
export function Layout() {
  const { usuario } = useSessao();
  if (!usuario) return null;

  return (
    <div className="layout">
      <Menu usuario={usuario} />
      <div className="area-principal">
        <Header />
        <main className="conteudo">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
