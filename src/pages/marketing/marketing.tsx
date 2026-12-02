import { Megaphone } from "lucide-react";

import { EmConstrucao } from "@/components/em_construcao/em_construcao";

import "./marketing.css";

export function Marketing() {
  return (
    <div className="pagina-marketing">
      <EmConstrucao
        titulo="Marketing"
        icone={Megaphone}
      />
    </div>
  );
}
