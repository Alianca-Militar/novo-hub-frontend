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
import { Clientes } from "@/pages/cadastros/clientes/clientes";
import { TiposCliente } from "@/pages/cadastros/tipos_cliente/tipos_cliente";
import { FaccionistaPagina } from "@/pages/outsourcing/faccionistas/faccionista/faccionista";
import { Faccionistas } from "@/pages/outsourcing/faccionistas/faccionistas";
import { FichaPagina } from "@/pages/cadastros/fichas/ficha/ficha";
import { Fichas } from "@/pages/cadastros/fichas/fichas";
import { GruposSap } from "@/pages/cadastros/grupos_sap/grupos_sap";
import { Horarios } from "@/pages/cadastros/horarios/horarios";
import { Maquinas } from "@/pages/cadastros/maquinas/maquinas";
import { MateriasPrimas } from "@/pages/cadastros/materias_primas/materias_primas";
import { Partes } from "@/pages/cadastros/partes/partes";
import { Produtos } from "@/pages/cadastros/produtos/produtos";
import { PrecosFaccao } from "@/pages/outsourcing/precos_faccao/precos_faccao";
import { ReferenciaPagina } from "@/pages/cadastros/referencias/referencia/referencia";
import { Referencias } from "@/pages/cadastros/referencias/referencias";
import { Setores } from "@/pages/cadastros/setores/setores";
import { TabelasAuxiliares } from "@/pages/cadastros/tabelas/tabelas";
import { Tvs } from "@/pages/cadastros/tvs/tvs";
import { Comercial } from "@/pages/comercial/comercial";
import { DpRh } from "@/pages/dp_rh/dp_rh";
import { NaoEncontrada } from "@/pages/erros/nao_encontrada/nao_encontrada";
import { BordadoPedido } from "@/pages/demandas/bordados/bordado";
import { Bordados } from "@/pages/demandas/bordados/bordados";
import { ImprimirBordado, ImprimirConsolidado } from "@/pages/demandas/bordados/imprimir";
import { Demandas } from "@/pages/demandas/demandas";
import { DemandasLojas } from "@/pages/demandas/pedidos/pedidos";
import { PedidoDemanda } from "@/pages/demandas/pedido/pedido";
import { ImprimirPedidoDemanda } from "@/pages/demandas/pedido/imprimir";
import { EmProducao } from "@/pages/demandas/relatorios/em_producao";
import { Necessidade, Relatorios } from "@/pages/demandas/relatorios/relatorios";
import { Estoque } from "@/pages/estoque/estoque";
import { InventarioPagina } from "@/pages/estoque/inventario/inventario";
import { Inventarios } from "@/pages/estoque/inventarios/inventarios";
import { Movimentacoes } from "@/pages/estoque/movimentos/movimentos";
import { PickingPagina } from "@/pages/estoque/picking/picking";
import { Pickings } from "@/pages/estoque/pickings/pickings";
import { SepararPedidos } from "@/pages/estoque/separar/separar";
import { SugestoesMinimo } from "@/pages/estoque/sugestoes/sugestoes";
import { ProdutoEstoque } from "@/pages/estoque/produto/produto";
import { ProdutosEstoque } from "@/pages/estoque/produtos/produtos";
import { Financeiro } from "@/pages/financeiro/financeiro";
import { NfCarga } from "@/pages/financeiro/nf/nf";
import { NfsPendentes } from "@/pages/financeiro/nf/nfs";
import { Home } from "@/pages/home/home";
import { ManualGestao } from "@/pages/manual_gestao/manual_gestao";
import { Marketing } from "@/pages/marketing/marketing";
import { MinhaConta } from "@/pages/minha_conta/minha_conta";
import { EtiquetasOc } from "@/pages/pcp/etiquetas_oc/etiquetas_oc";
import { ImprimirOc } from "@/pages/pcp/imprimir_oc/imprimir_oc";
import { ImprimirOp } from "@/pages/pcp/imprimir_op/imprimir_op";
import { KanbanPcp } from "@/pages/pcp/kanban/kanban_pcp";
import { NovaOp } from "@/pages/pcp/nova_op/nova_op";
import { OcPagina } from "@/pages/pcp/oc/oc";
import { OpPagina } from "@/pages/pcp/op/op";
import { OrdensCorte } from "@/pages/pcp/ordens_corte/ordens_corte";
import { OrdensProducao } from "@/pages/pcp/ordens_producao/ordens_producao";
import { DashboardLoja } from "@/pages/lojas/dashboard/dashboard";
import { EscolherLoja, LojaLayout } from "@/pages/lojas/lojas";
import { PedidoLoja } from "@/pages/lojas/pedido/pedido";
import { PedidosLoja } from "@/pages/lojas/pedidos/pedidos";
import { SolicitacoesCompra } from "@/pages/lojas/compras/compras";
import { NovaSolicitacaoCompra } from "@/pages/lojas/compras/nova";
import { SolicitacaoCompraLoja } from "@/pages/lojas/compras/solicitacao";
import { AprovacaoCompra, AprovacaoCompras, Aprovacoes } from "@/pages/aprovacoes/aprovacoes";
import { ProdutosLoja } from "@/pages/cadastros/produtos_loja/produtos_loja";
import { DeParaFornecedor } from "@/pages/cadastros/de_para/de_para";
import { ConferenciaCompra } from "@/pages/lojas/conferencia/conferencia";
import { ConferenciasCompra } from "@/pages/lojas/conferencia/conferencias";
import { Envios } from "@/pages/outsourcing/envios/envios";
import { Outsourcing } from "@/pages/outsourcing/outsourcing";
import { DashboardOutsourcing } from "@/pages/outsourcing/dashboard/dashboard";
import { Pagamento } from "@/pages/outsourcing/pagamento/pagamento";
import { Romaneio } from "@/pages/outsourcing/romaneio/romaneio";
import { DashboardPcp } from "@/pages/pcp/dashboard/dashboard";
import { Pcp } from "@/pages/pcp/pcp";
import { Apontamentos } from "@/pages/pcp/produtividade/apontamentos";
import { Produtividade } from "@/pages/pcp/produtividade/produtividade";
import { Tempos } from "@/pages/pcp/tempos/tempos";
import { TvKanban } from "@/pages/tv/kanban/kanban";
import { TvProducao } from "@/pages/tv/producao/producao";
import { TvQuiosque } from "@/pages/tv/quiosque/quiosque";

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
  // TV da fábrica em modo quiosque: sem login de usuário, ativada por código (Cadastros → TVs).
  { path: "/tv", element: <TvQuiosque /> },

  // Logadas
  {
    element: <RotaProtegida />,
    children: [
      // TVs: tela cheia, sem o menu do HUB.
      modulo("pcp", "tv/kanban", <TvKanban />),
      modulo("pcp", "tv/producao", <TvProducao />),
      {
        element: <Layout />,
        children: [
          { index: true, element: <Home /> },
          modulo("pcp", "pcp", <Pcp />, [
            { index: true, element: <Navigate to="dashboard" replace /> },
            { path: "dashboard", element: <DashboardPcp /> },
            { path: "kanban", element: <KanbanPcp /> },
            { path: "ocs", element: <OrdensCorte /> },
            { path: "ops", element: <OrdensProducao /> },
            { path: "apontamentos", element: <Apontamentos /> },
            { path: "produtividade", element: <Produtividade /> },
            { path: "tempos", element: <Tempos /> },
          ]),
          modulo("pcp", "pcp/ops/nova", <NovaOp />),
          modulo("pcp", "pcp/ops/:id", <OpPagina />),
          modulo("pcp", "pcp/ops/:id/imprimir", <ImprimirOp />),
          modulo("pcp", "pcp/ocs/:id", <OcPagina />),
          modulo("pcp", "pcp/ocs/:id/imprimir", <ImprimirOc />),
          modulo("pcp", "pcp/ocs/:id/etiquetas", <EtiquetasOc />),
          modulo("demandas", "demandas", <Demandas />, [
            { index: true, element: <Navigate to="demandas" replace /> },
            { path: "demandas", element: <DemandasLojas /> },
            { path: "bordados", element: <Bordados /> },
            { path: "bordados/:id", element: <BordadoPedido /> },
            { path: "pedidos/:id", element: <PedidoDemanda /> },
            {
              path: "relatorios",
              element: <Relatorios />,
              children: [
                { index: true, element: <Navigate to="necessidade" replace /> },
                { path: "necessidade", element: <Necessidade /> },
                { path: "em-producao", element: <EmProducao /> },
              ],
            },
          ]),
          modulo("demandas", "demandas/pedidos/:id/imprimir", <ImprimirPedidoDemanda />),
          modulo("demandas", "demandas/bordados/consolidado", <ImprimirConsolidado />),
          modulo("demandas", "demandas/bordados/:id/imprimir", <ImprimirBordado />),
          modulo("outsourcing", "outsourcing", <Outsourcing />, [
            { index: true, element: <Navigate to="dashboard" replace /> },
            { path: "dashboard", element: <DashboardOutsourcing /> },
            { path: "envios", element: <Envios /> },
            { path: "pagamento", element: <Pagamento /> },
            { path: "faccionistas", element: <Faccionistas /> },
            { path: "faccionistas/:id", element: <FaccionistaPagina /> },
            { path: "precos", element: <PrecosFaccao /> },
          ]),
          modulo("outsourcing", "outsourcing/envios/:id/romaneio", <Romaneio />),
          modulo("cadastros", "cadastros", <Cadastros />, [
            { index: true, element: <Navigate to="setores" replace /> },
            { path: "setores", element: <Setores /> },
            { path: "maquinas", element: <Maquinas /> },
            { path: "estacoes", element: <Estacoes /> },
            { path: "horarios", element: <Horarios /> },
            { path: "caixas", element: <Caixas /> },
            { path: "grupos-sap", element: <GruposSap /> },
            { path: "produtos", element: <Produtos /> },
            { path: "referencias", element: <Referencias /> },
            { path: "referencias/:id", element: <ReferenciaPagina /> },
            { path: "tabelas", element: <TabelasAuxiliares /> },
            { path: "materias-primas", element: <MateriasPrimas /> },
            { path: "partes", element: <Partes /> },
            { path: "fichas", element: <Fichas /> },
            { path: "fichas/:id", element: <FichaPagina /> },
            { path: "tvs", element: <Tvs /> },
            { path: "tipos-cliente", element: <TiposCliente /> },
            { path: "clientes", element: <Clientes /> },
            { path: "tipos-fornecedor", element: <TiposCliente key="fornecedores" tipo="fornecedores" /> },
            { path: "fornecedores", element: <Clientes key="fornecedores" tipo="fornecedores" /> },
            { path: "produtos-loja", element: <ProdutosLoja /> },
            { path: "de-para-fornecedor", element: <DeParaFornecedor /> },
          ]),
          modulo("lojas", "lojas", <EscolherLoja />),
          modulo("lojas", "lojas/:loja", <LojaLayout />, [
            { index: true, element: <Navigate to="dashboard" replace /> },
            { path: "dashboard", element: <DashboardLoja /> },
            { path: "pedidos", element: <PedidosLoja /> },
            { path: "pedidos/:id", element: <PedidoLoja /> },
            { path: "personalizados", element: <PedidosLoja tipo="personalizado" /> },
            { path: "personalizados/:id", element: <PedidoLoja /> },
            { path: "historico", element: <PedidosLoja historico /> },
            { path: "compras", element: <SolicitacoesCompra /> },
            { path: "compras/nova", element: <NovaSolicitacaoCompra /> },
            { path: "compras/:id", element: <SolicitacaoCompraLoja /> },
            { path: "conferencia", element: <ConferenciasCompra /> },
            { path: "conferencia/:id", element: <ConferenciaCompra /> },
          ]),
          modulo("aprovacoes", "aprovacoes", <Aprovacoes />, [
            { index: true, element: <Navigate to="compras" replace /> },
            { path: "compras", element: <AprovacaoCompras /> },
            { path: "compras/:id", element: <AprovacaoCompra /> },
          ]),
          modulo("comercial", "comercial", <Comercial />),
          modulo("financeiro", "financeiro", <Financeiro />, [
            { index: true, element: <Navigate to="nf" replace /> },
            { path: "nf", element: <NfsPendentes /> },
            { path: "nf/:id", element: <NfCarga /> },
          ]),
          modulo("estoque", "estoque", <Estoque />, [
            { index: true, element: <Navigate to="produtos" replace /> },
            { path: "produtos", element: <ProdutosEstoque /> },
            { path: "movimentos", element: <Movimentacoes /> },
            { path: "inventarios", element: <Inventarios /> },
            { path: "separar", element: <SepararPedidos /> },
            { path: "pickings", element: <Pickings /> },
            { path: "sugestoes", element: <SugestoesMinimo /> },
          ]),
          modulo("estoque", "estoque/produtos/:id", <ProdutoEstoque />),
          modulo("estoque", "estoque/inventarios/:id", <InventarioPagina />),
          modulo("estoque", "estoque/pickings/:id", <PickingPagina />),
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
