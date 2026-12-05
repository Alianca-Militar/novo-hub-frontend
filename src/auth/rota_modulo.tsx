import { pode } from "@/shared";
import { Outlet } from "react-router";

import { SemPermissao } from "@/pages/erros/sem_permissao/sem_permissao";

import { useSessao } from "./use_sessao";

/** Páginas de um módulo: só para quem tem "visualizar" nele. Fica dentro da RotaProtegida. */
export function RotaModulo({ modulo }: { modulo: string }) {
  const { usuario } = useSessao();
  if (!pode(usuario, modulo)) return <SemPermissao />;
  return <Outlet />;
}
