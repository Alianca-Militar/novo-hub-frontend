/** Espelha o UsuarioSerializer do backend (apps/contas/api/serializers.py). */
export interface Usuario {
  id: number;
  username: string;
  email: string;
  nome: string;
  first_name: string;
  last_name: string;
  is_staff: boolean;
  is_superuser: boolean;
}

export interface Tokens {
  access: string;
  refresh: string;
}

export interface RespostaLogin extends Tokens {
  usuario: Usuario;
}
