import { Store } from "lucide-react";

import { EmConstrucao } from "@/components/em_construcao/em_construcao";

import "./lojas.css";

export function AdminLojas() {
  return (
    <div className="pagina-admin-lojas">
      <EmConstrucao
        titulo="Lojas"
        descricao="Cadastro das lojas do grupo."
        icone={Store}
      />
    </div>
  );
}
