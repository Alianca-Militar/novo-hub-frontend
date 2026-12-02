import { Warehouse } from "lucide-react";

import { EmConstrucao } from "@/components/em_construcao/em_construcao";

import "./estoque.css";

export function Estoque() {
  return (
    <div className="pagina-estoque">
      <EmConstrucao
        titulo="Estoque"
        descricao="Produto acabado, matéria-prima, conferência e cargas."
        icone={Warehouse}
      />
    </div>
  );
}
