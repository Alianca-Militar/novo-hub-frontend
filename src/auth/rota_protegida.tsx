import { Navigate, Outlet, useLocation } from "react-router";

import { useSessao } from "./use_sessao";

/** Só deixa passar quem está logado; os demais vão para o login e voltam depois. */
export function RotaProtegida() {
  const { usuario, carregando } = useSessao();
  const local = useLocation();

  if (carregando) return <div className="carregando-tela">Carregando…</div>;
  if (!usuario) return <Navigate to="/login" replace state={{ de: local.pathname + local.search }} />;
  return <Outlet />;
}
