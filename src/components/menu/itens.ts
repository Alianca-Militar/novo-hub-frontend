import { pode, type Usuario } from "@/shared";
import {
  BadgeCheck,
  BookOpen,
  Briefcase,
  ClipboardList,
  Factory,
  Handshake,
  House,
  Kanban,
  ListTodo,
  Landmark,
  Megaphone,
  Plug,
  ScrollText,
  Settings,
  Store,
  Truck,
  UserCog,
  Users,
  Warehouse,
  type LucideIcon,
} from "lucide-react";

export interface ItemMenu {
  rotulo: string;
  caminho: string;
  icone: LucideIcon;
  /** Chave do módulo (tabela Modulo do backend), usada pelas permissões. Num grupo, fica vazia. */
  modulo: string;
  /** Grupo (ex.: Produção): os submódulos, cada um com a sua permissão. O grupo aparece se algum aparecer. */
  filhos?: ItemMenu[];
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
      {
        rotulo: "Produção",
        caminho: "/producao",
        icone: Factory,
        modulo: "",
        filhos: [
          { rotulo: "PCP", caminho: "/pcp", icone: Kanban, modulo: "pcp" },
          { rotulo: "Demandas", caminho: "/demandas", icone: ListTodo, modulo: "demandas" },
          { rotulo: "Outsourcing", caminho: "/outsourcing", icone: Truck, modulo: "outsourcing" },
        ],
      },
      { rotulo: "Cadastros", caminho: "/cadastros", icone: ClipboardList, modulo: "cadastros" },
      {
        rotulo: "Comercial",
        caminho: "/comercial-grupo",
        icone: Handshake,
        modulo: "",
        filhos: [
          { rotulo: "Lojas", caminho: "/lojas", icone: Store, modulo: "lojas" },
          { rotulo: "B2B", caminho: "/comercial", icone: Briefcase, modulo: "comercial" },
        ],
      },
      { rotulo: "Aprovações", caminho: "/aprovacoes", icone: BadgeCheck, modulo: "aprovacoes" },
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

function visivel(item: ItemMenu, usuario: Usuario): ItemMenu | null {
  if (!item.filhos) return podeVer(item, usuario) ? item : null;
  const filhos = item.filhos.filter((filho) => podeVer(filho, usuario));
  return filhos.length ? { ...item, filhos } : null;
}

export function secoesVisiveis(usuario: Usuario): SecaoMenu[] {
  return SECOES_MENU.filter((secao) => !secao.somenteAdmin || usuario.is_staff)
    .map((secao) => ({
      ...secao,
      itens: secao.itens.map((item) => visivel(item, usuario)).filter((item) => item !== null),
    }))
    .filter((secao) => secao.itens.length > 0);
}
