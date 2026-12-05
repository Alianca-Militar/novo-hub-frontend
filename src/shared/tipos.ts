/** Espelha o UsuarioSerializer do backend (apps/contas/api/serializers.py). */
export interface Usuario {
  id: number;
  username: string;
  email: string;
  nome: string;
  cargo: string;
  /** Link da foto; vazio = mostrar as iniciais (avatar_iniciais). */
  avatar_url: string;
  avatar_iniciais: string;
  is_staff: boolean;
  is_superuser: boolean;
  /** Módulo → ações liberadas: {"pcp": ["visualizar", "editar"]}. Vazio para admin (acesso total). */
  permissoes: Record<string, AcaoModulo[]>;
}

/** Ações da matriz de permissões por módulo (Permissao.ACOES no backend). */
export type AcaoModulo = "visualizar" | "criar" | "editar" | "excluir" | "aprovar" | "exportar";

export interface Tokens {
  access: string;
  refresh: string;
}

export interface RespostaLogin extends Tokens {
  usuario: Usuario;
}
