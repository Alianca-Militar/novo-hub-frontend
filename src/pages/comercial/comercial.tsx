import { Handshake } from "lucide-react";

import { EmConstrucao } from "@/components/em_construcao/em_construcao";

import "./comercial.css";

export function Comercial() {
  return (
    <div className="pagina-comercial">
      <EmConstrucao
        titulo="B2B"
        descricao="Clientes e pedidos B2B (vendas para empresas e órgãos)."
        icone={Handshake}
      />
    </div>
  );
}
