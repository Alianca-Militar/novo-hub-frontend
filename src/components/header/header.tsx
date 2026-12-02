import { LogOut, UserRound } from "lucide-react";

import { useSessao } from "@/auth/use_sessao";

import "./header.css";

export function Header() {
  const { usuario, sair } = useSessao();

  return (
    <header className="barra-superior">
      <span className="usuario">
        <UserRound size={16} />
        {usuario?.nome}
      </span>
      <button className="botao botao-secundario" onClick={() => void sair()}>
        <LogOut size={16} />
        Sair
      </button>
    </header>
  );
}
