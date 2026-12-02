import { Users } from "lucide-react";

import { EmConstrucao } from "@/components/em_construcao/em_construcao";

import "./dp_rh.css";

export function DpRh() {
  return (
    <div className="pagina-dp-rh">
      <EmConstrucao
        titulo="DP / RH"
        descricao="Colaboradores, documentos, advertências e onboarding."
        icone={Users}
      />
    </div>
  );
}
