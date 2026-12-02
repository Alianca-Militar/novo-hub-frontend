import { ScrollText } from "lucide-react";

import { EmConstrucao } from "@/components/em_construcao/em_construcao";

import "./logs.css";

export function AdminLogs() {
  return (
    <div className="pagina-admin-logs">
      <EmConstrucao
        titulo="Logs"
        descricao="Auditoria: quem fez o quê e quando."
        icone={ScrollText}
      />
    </div>
  );
}
