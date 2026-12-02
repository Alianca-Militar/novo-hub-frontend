import { Handshake } from "lucide-react";

import { EmConstrucao } from "@/components/em_construcao/em_construcao";

import "./comercial.css";

export function Comercial() {
  return (
    <div className="pagina-comercial">
      <EmConstrucao
        titulo="Comercial"
        descricao="Clientes e pedidos comerciais."
        icone={Handshake}
      />
    </div>
  );
}
