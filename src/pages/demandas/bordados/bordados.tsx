import { Shirt } from "lucide-react";

import { EmConstrucao } from "@/components/em_construcao/em_construcao";

/** Produção › Demandas › Bordados: camisas personalizadas dos pedidos (chega com as Lojas, S14). */
export function Bordados() {
  return (
    <EmConstrucao
      titulo="Bordados"
      descricao="Camisas personalizadas dos pedidos: texto do bordado, tamanho e marcar como bordada. Chega junto com o módulo de Lojas."
      icone={Shirt}
    />
  );
}
