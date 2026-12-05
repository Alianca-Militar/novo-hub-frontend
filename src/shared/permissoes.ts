import type { AcaoModulo, Usuario } from "./tipos";

/**
 * Se o usuário pode fazer a ação no módulo. Administradores (is_staff) podem tudo.
 * Só esconde/mostra no front: quem garante de verdade é a API (PermissaoModulo no backend).
 */
export function pode(usuario: Usuario | null, modulo: string, acao: AcaoModulo = "visualizar"): boolean {
  if (!usuario) return false;
  if (usuario.is_staff) return true;
  return usuario.permissoes[modulo]?.includes(acao) ?? false;
}
