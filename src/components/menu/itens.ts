import type { Usuario } from "@hub/shared";
import {
  BookOpen,
  Factory,
  Handshake,
  House,
  Landmark,
  Megaphone,
  Plug,
  ScrollText,
  Settings,
  Store,
  UserCog,
  Users,
  Warehouse,
  type LucideIcon,
} from "lucide-react";

export interface ItemMenu {
  rotulo: string;
  caminho: string;
  icone: LucideIcon;
  /** Chave do módulo, usada pelas permissões (HA-4). */
  modulo: string;
}

export interface SecaoMenu {
  titulo?: string;
  /** Seção só para administradores (is_staff). */
  somenteAdmin?: boolean;
  itens: ItemMenu[];
}

/** Menu lateral. Cada página nova entra aqui junto com a rota em `rotas.tsx`. */
export const SECOES_MENU: SecaoMenu[] = [
  {
    itens: [
      { rotulo: "Início", caminho: "/", icone: House, modulo: "home" },
      { rotulo: "PCP", caminho: "/pcp", icone: Factory, modulo: "pcp" },
      { rotulo: "Comercial", caminho: "/comercial", icone: Handshake, modulo: "comercial" },
      { rotulo: "Financeiro", caminho: "/financeiro", icone: Landmark, modulo: "financeiro" },
      { rotulo: "Estoque", caminho: "/estoque", icone: Warehouse, modulo: "estoque" },
      { rotulo: "DP / RH", caminho: "/dp-rh", icone: Users, modulo: "dp_rh" },
      { rotulo: "Marketing", caminho: "/marketing", icone: Megaphone, modulo: "marketing" },
      { rotulo: "Manual de Gestão", caminho: "/manual-gestao", icone: BookOpen, modulo: "manual_gestao" },
    ],
  },
  {
    titulo: "Administração",
    somenteAdmin: true,
    itens: [
      { rotulo: "Usuários", caminho: "/admin/usuarios", icone: UserCog, modulo: "admin" },
      { rotulo: "Lojas", caminho: "/admin/lojas", icone: Store, modulo: "admin" },
      { rotulo: "Integrações", caminho: "/admin/integracoes", icone: Plug, modulo: "admin" },
      { rotulo: "Logs", caminho: "/admin/logs", icone: ScrollText, modulo: "admin" },
      { rotulo: "Configurações", caminho: "/admin/configuracoes", icone: Settings, modulo: "admin" },
    ],
  },
];

/**
 * Se o usuário vê o item no menu.
 * Por enquanto todo usuário logado vê os módulos; as permissões por módulo/tela entram no HA-4.
 */
export function podeVer(_item: ItemMenu, _usuario: Usuario): boolean {
  return true;
}

export function secoesVisiveis(usuario: Usuario): SecaoMenu[] {
  return SECOES_MENU.filter((secao) => !secao.somenteAdmin || usuario.is_staff)
    .map((secao) => ({ ...secao, itens: secao.itens.filter((item) => podeVer(item, usuario)) }))
    .filter((secao) => secao.itens.length > 0);
}
