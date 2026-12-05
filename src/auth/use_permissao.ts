import { pode, type AcaoModulo } from "@/shared";
import { useCallback } from "react";

import { useSessao } from "./use_sessao";

/**
 * Permissões do usuário logado num módulo, para mostrar/esconder botões:
 *   const podePcp = usePermissao("pcp");
 *   {podePcp("aprovar") && <button>Aprovar</button>}
 */
export function usePermissao(modulo: string) {
  const { usuario } = useSessao();
  return useCallback((acao: AcaoModulo = "visualizar") => pode(usuario, modulo, acao), [usuario, modulo]);
}
