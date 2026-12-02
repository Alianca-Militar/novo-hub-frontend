import { Landmark } from "lucide-react";

import { EmConstrucao } from "@/components/em_construcao/em_construcao";

import "./financeiro.css";

export function Financeiro() {
  return (
    <div className="pagina-financeiro">
      <EmConstrucao
        titulo="Financeiro"
        descricao="Notas de entrada, compras e aprovações."
        icone={Landmark}
      />
    </div>
  );
}
