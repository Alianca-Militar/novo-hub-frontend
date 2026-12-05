import { Search } from "lucide-react";

import "./busca.css";

interface PropsBusca {
  valor: string;
  aoMudar: (valor: string) => void;
  placeholder: string;
}

/** Campo de busca com lupa, para o topo das listagens. */
export function Busca({ valor, aoMudar, placeholder }: PropsBusca) {
  return (
    <label className="busca">
      <Search size={16} />
      <input
        type="search"
        placeholder={placeholder}
        aria-label={placeholder}
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
      />
    </label>
  );
}
