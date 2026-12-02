import { Settings } from "lucide-react";

import { EmConstrucao } from "@/components/em_construcao/em_construcao";

import "./configuracoes.css";

export function AdminConfiguracoes() {
  return (
    <div className="pagina-admin-configuracoes">
      <EmConstrucao
        titulo="Configurações"
        descricao="Parâmetros gerais do sistema."
        icone={Settings}
      />
    </div>
  );
}
