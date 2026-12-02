import { ErroApi } from "@hub/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";

import { ProvedorSessao } from "@/auth/sessao";
import { rotas } from "@/rotas";

import "@hub/shared/estilos/tokens.css";
import "@/estilos/global.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      // Não repete erro de permissão/inexistente; erro de rede ou servidor tenta mais 2 vezes.
      retry: (tentativas, erro) =>
        !(erro instanceof ErroApi && [400, 401, 403, 404].includes(erro.status)) && tentativas < 2,
    },
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ProvedorSessao>
        <RouterProvider router={rotas} />
      </ProvedorSessao>
    </QueryClientProvider>
  </StrictMode>,
);
