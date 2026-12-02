import { createBrowserRouter } from "react-router";

import { AdminConfiguracoes } from "@/admin/configuracoes/configuracoes";
import { AdminIntegracoes } from "@/admin/integracoes/integracoes";
import { AdminLogs } from "@/admin/logs/logs";
import { AdminLojas } from "@/admin/lojas/lojas";
import { AdminUsuarios } from "@/admin/usuarios/usuarios";
import { EsqueciSenha } from "@/auth/esqueci_senha/esqueci_senha";
import { Login } from "@/auth/login/login";
import { RedefinirSenha } from "@/auth/redefinir_senha/redefinir_senha";
import { RotaAdmin } from "@/auth/rota_admin";
import { RotaProtegida } from "@/auth/rota_protegida";
import { Layout } from "@/components/layout/layout";
import { Comercial } from "@/pages/comercial/comercial";
import { DpRh } from "@/pages/dp_rh/dp_rh";
import { NaoEncontrada } from "@/pages/erros/nao_encontrada/nao_encontrada";
import { Estoque } from "@/pages/estoque/estoque";
import { Financeiro } from "@/pages/financeiro/financeiro";
import { Home } from "@/pages/home/home";
import { ManualGestao } from "@/pages/manual_gestao/manual_gestao";
import { Marketing } from "@/pages/marketing/marketing";
import { Pcp } from "@/pages/pcp/pcp";

export const rotas = createBrowserRouter([
  // Públicas
  { path: "/login", element: <Login /> },
  { path: "/esqueci-senha", element: <EsqueciSenha /> },
  { path: "/redefinir-senha/:uid/:token", element: <RedefinirSenha /> },

  // Logadas
  {
    element: <RotaProtegida />,
    children: [
      {
        element: <Layout />,
        children: [
          { index: true, element: <Home /> },
          { path: "pcp", element: <Pcp /> },
          { path: "comercial", element: <Comercial /> },
          { path: "financeiro", element: <Financeiro /> },
          { path: "estoque", element: <Estoque /> },
          { path: "dp-rh", element: <DpRh /> },
          { path: "marketing", element: <Marketing /> },
          { path: "manual-gestao", element: <ManualGestao /> },
          {
            path: "admin",
            element: <RotaAdmin />,
            children: [
              { path: "usuarios", element: <AdminUsuarios /> },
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
