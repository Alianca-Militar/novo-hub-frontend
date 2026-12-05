import type { ReactNode } from "react";
import { createBrowserRouter, Navigate, type RouteObject } from "react-router";

import { AdminConfiguracoes } from "@/admin/configuracoes/configuracoes";
import { AdminIntegracoes } from "@/admin/integracoes/integracoes";
import { AdminLogs } from "@/admin/logs/logs";
import { AdminLojas } from "@/admin/lojas/lojas";
import { UsuarioForm } from "@/admin/usuarios/usuario_form/usuario_form";
import { AdminUsuarios } from "@/admin/usuarios/usuarios";
import { EsqueciSenha } from "@/auth/esqueci_senha/esqueci_senha";
import { Login } from "@/auth/login/login";
import { RedefinirSenha } from "@/auth/redefinir_senha/redefinir_senha";
import { RotaAdmin } from "@/auth/rota_admin";
import { RotaModulo } from "@/auth/rota_modulo";
import { RotaProtegida } from "@/auth/rota_protegida";
import { Layout } from "@/components/layout/layout";
import { Caixas } from "@/pages/cadastros/caixas/caixas";
import { Cadastros } from "@/pages/cadastros/cadastros";
import { Estacoes } from "@/pages/cadastros/estacoes/estacoes";
import { FaccionistaPagina } from "@/pages/cadastros/faccionistas/faccionista/faccionista";
import { Faccionistas } from "@/pages/cadastros/faccionistas/faccionistas";
import { FichaPagina } from "@/pages/cadastros/fichas/ficha/ficha";
import { Fichas } from "@/pages/cadastros/fichas/fichas";
import { GruposSap } from "@/pages/cadastros/grupos_sap/grupos_sap";
import { Maquinas } from "@/pages/cadastros/maquinas/maquinas";
import { MateriasPrimas } from "@/pages/cadastros/materias_primas/materias_primas";
import { Partes } from "@/pages/cadastros/partes/partes";
import { Produtos } from "@/pages/cadastros/produtos/produtos";
import { PrecosFaccao } from "@/pages/cadastros/precos_faccao/precos_faccao";
import { ReferenciaPagina } from "@/pages/cadastros/referencias/referencia/referencia";
import { Referencias } from "@/pages/cadastros/referencias/referencias";
import { Setores } from "@/pages/cadastros/setores/setores";
import { Comercial } from "@/pages/comercial/comercial";
import { DpRh } from "@/pages/dp_rh/dp_rh";
import { NaoEncontrada } from "@/pages/erros/nao_encontrada/nao_encontrada";
import { Estoque } from "@/pages/estoque/estoque";
import { Financeiro } from "@/pages/financeiro/financeiro";
import { Home } from "@/pages/home/home";
import { ManualGestao } from "@/pages/manual_gestao/manual_gestao";
import { Marketing } from "@/pages/marketing/marketing";
import { MinhaConta } from "@/pages/minha_conta/minha_conta";
import { Pcp } from "@/pages/pcp/pcp";

/** Página de um módulo: só abre para quem tem "visualizar" nele (a chave é a mesma do menu e do backend). */
function modulo(chave: string, caminho: string, elemento: ReactNode, filhas?: RouteObject[]): RouteObject {
  return {
    element: <RotaModulo modulo={chave} />,
    children: [{ path: caminho, element: elemento, children: filhas }],
  };
}

export const rotas = createBrowserRouter([
  // Públicas
  { path: "/login", element: <Login /> },
  { path: "/esqueci-senha", element: <EsqueciSenha /> },
  { path: "/redefinir-senha/:uid/:token", element: <RedefinirSenha /> },
  { path: "/criar-senha/:uid/:token", element: <RedefinirSenha convite /> },

  // Logadas
  {
    element: <RotaProtegida />,
    children: [
      {
        element: <Layout />,
        children: [
          { index: true, element: <Home /> },
          modulo("pcp", "pcp", <Pcp />),
          modulo("cadastros", "cadastros", <Cadastros />, [
            { index: true, element: <Navigate to="setores" replace /> },
            { path: "setores", element: <Setores /> },
            { path: "maquinas", element: <Maquinas /> },
            { path: "estacoes", element: <Estacoes /> },
            { path: "caixas", element: <Caixas /> },
            { path: "grupos-sap", element: <GruposSap /> },
            { path: "produtos", element: <Produtos /> },
            { path: "referencias", element: <Referencias /> },
            { path: "referencias/:id", element: <ReferenciaPagina /> },
            { path: "materias-primas", element: <MateriasPrimas /> },
            { path: "partes", element: <Partes /> },
            { path: "fichas", element: <Fichas /> },
            { path: "fichas/:id", element: <FichaPagina /> },
            { path: "faccionistas", element: <Faccionistas /> },
            { path: "faccionistas/:id", element: <FaccionistaPagina /> },
            { path: "precos-faccao", element: <PrecosFaccao /> },
          ]),
          modulo("comercial", "comercial", <Comercial />),
          modulo("financeiro", "financeiro", <Financeiro />),
          modulo("estoque", "estoque", <Estoque />),
          modulo("dp-rh", "dp-rh", <DpRh />),
          modulo("marketing", "marketing", <Marketing />),
          modulo("manual-gestao", "manual-gestao", <ManualGestao />),
          { path: "minha-conta", element: <MinhaConta /> },
          {
            path: "admin",
            element: <RotaAdmin />,
            children: [
              { path: "usuarios", element: <AdminUsuarios /> },
              { path: "usuarios/novo", element: <UsuarioForm /> },
              { path: "usuarios/:id", element: <UsuarioForm /> },
              { path: "lojas", element: <AdminLojas /> },
              { path: "integracoes", element: <AdminIntegracoes /> },
              { path: "logs", element: <AdminLogs /> },
              { path: "configuracoes", element: <AdminConfiguracoes /> },
            ],
          },
          { path: "*", element: <NaoEncontrada /> },
        ],
      },
    ],
  },
]);
