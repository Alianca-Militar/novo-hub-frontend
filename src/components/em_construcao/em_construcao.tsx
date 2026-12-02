import { Construction, type LucideIcon } from "lucide-react";

import "./em_construcao.css";

interface PropsEmConstrucao {
  titulo: string;
  descricao?: string;
  icone?: LucideIcon;
}

/** Marcador para páginas ainda não implementadas. */
export function EmConstrucao({ titulo, descricao, icone: Icone = Construction }: PropsEmConstrucao) {
  return (
    <div className="em-construcao">
      <h1>{titulo}</h1>
      <div className="cartao aviso">
        <Icone size={28} />
        <div>
          <strong>Em construção</strong>
          <p>{descricao ?? "Esta área ainda está sendo desenvolvida."}</p>
        </div>
      </div>
    </div>
  );
}
