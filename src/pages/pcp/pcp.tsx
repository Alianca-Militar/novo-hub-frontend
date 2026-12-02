import { Factory } from "lucide-react";

import { EmConstrucao } from "@/components/em_construcao/em_construcao";

import "./pcp.css";

export function Pcp() {
  return (
    <div className="pagina-pcp">
      <EmConstrucao
        titulo="PCP"
        descricao="Ordens de corte, ordens de produção e etiquetas."
        icone={Factory}
      />
    </div>
  );
}
