import { Plug } from "lucide-react";

import { EmConstrucao } from "@/components/em_construcao/em_construcao";

import "./integracoes.css";

export function AdminIntegracoes() {
  return (
    <div className="pagina-admin-integracoes">
      <EmConstrucao
        titulo="Integrações"
        descricao="Conexões com sistemas externos (SAP B1, CNP, ZeptoMail)."
        icone={Plug}
      />
    </div>
  );
}
