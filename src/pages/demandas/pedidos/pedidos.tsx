import { ShoppingBag } from "lucide-react";

import { EmConstrucao } from "@/components/em_construcao/em_construcao";

/** Produção › Demandas › Demandas: itens dos pedidos das lojas pendentes de produção (chega com as Lojas, S14). */
export function DemandasLojas() {
  return (
    <EmConstrucao
      titulo="Demandas das lojas"
      descricao="Itens dos pedidos da Loja BH, Loja JF e Comercial que ainda precisam ser produzidos. Chega junto com o módulo de Lojas."
      icone={ShoppingBag}
    />
  );
}
