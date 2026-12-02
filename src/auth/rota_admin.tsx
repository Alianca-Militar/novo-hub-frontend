import { Navigate, Outlet } from "react-router";

import { useSessao } from "./use_sessao";

/** Páginas de administração: só para administradores (is_staff). Fica dentro da RotaProtegida. */
export function RotaAdmin() {
  const { usuario } = useSessao();
  if (!usuario?.is_staff) return <Navigate to="/" replace />;
  return <Outlet />;
}
