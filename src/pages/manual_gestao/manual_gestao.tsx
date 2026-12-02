import { BookOpen } from "lucide-react";

import { EmConstrucao } from "@/components/em_construcao/em_construcao";

import "./manual_gestao.css";

export function ManualGestao() {
  return (
    <div className="pagina-manual-gestao">
      <EmConstrucao
        titulo="Manual de Gestão"
        descricao="Manual oficial e playbooks por setor."
        icone={BookOpen}
      />
    </div>
  );
}
