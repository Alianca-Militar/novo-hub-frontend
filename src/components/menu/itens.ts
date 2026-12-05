import { pode, type Usuario } from "@/shared";
import {
  BookOpen,
  ClipboardList,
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
  /** Chave do módulo (tabela Modulo do backend), usada pelas permissões. */
  modulo: string;
}

export interface SecaoMenu {
  titulo?: string;
  /** Seção só para administradores (is_staff). */
  somenteAdmin?: boolean;
  itens: ItemMenu[];
}

/**
 * Menu lateral. Cada página nova entra aqui junto com a rota em `rotas.tsx`.
 * Módulo novo também precisa existir no backend (tabela Modulo, migration em apps/contas) com a mesma
 * chave, para aparecer na matriz de permissões do usuário.
 */
export const SECOES_MENU: SecaoMenu[] = [
  {
    itens: [
      { rotulo: "Início", caminho: "/", icone: House, modulo: "home" },
      { rotulo: "PCP", caminho: "/pcp", icone: Factory, modulo: "pcp" },
      { rotulo: "Cadastros", caminho: "/cadastros", icone: ClipboardList, modulo: "cadastros" },
      { rotulo: "Comercial", caminho: "/comercial", icone: Handshake, modulo: "comercial" },
      { rotulo: "Financeiro", caminho: "/financeiro", icone: Landmark, modulo: "financeiro" },
      { rotulo: "Estoque", caminho: "/estoque", icone: Warehouse, modulo: "estoque" },
      { rotulo: "DP / RH", caminho: "/dp-rh", icone: Users, modulo: "dp-rh" },
      { rotulo: "Marketing", caminho: "/marketing", icone: Megaphone, modulo: "marketing" },
      { rotulo: "Manual de Gestão", caminho: "/manual-gestao", icone: BookOpen, modulo: "manual-gestao" },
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

/** Módulos que todo usuário logado vê (não estão na matriz de permissões). */
const LIVRES = new Set(["home", "admin"]);

/** Se o usuário vê o item no menu: precisa de "visualizar" no módulo (admin vê tudo). */
export function podeVer(item: ItemMenu, usuario: Usuario): boolean {
  return LIVRES.has(item.modulo) || pode(usuario, item.modulo);
}

export function secoesVisiveis(usuario: Usuario): SecaoMenu[] {
  return SECOES_MENU.filter((secao) => !secao.somenteAdmin || usuario.is_staff)
    .map((secao) => ({ ...secao, itens: secao.itens.filter((item) => podeVer(item, usuario)) }))
    .filter((secao) => secao.itens.length > 0);
}
