import { ChevronDown, LogOut, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";

import { useSessao } from "@/auth/use_sessao";
import { Avatar } from "@/components/avatar/avatar";

import "./header.css";

export function Header() {
  const { usuario, sair } = useSessao();
  const [aberto, setAberto] = useState(false);
  const menu = useRef<HTMLDivElement>(null);

  // Fecha ao clicar fora ou apertar Esc.
  useEffect(() => {
    if (!aberto) return;
    const clique = (e: MouseEvent) => {
      if (!menu.current?.contains(e.target as Node)) setAberto(false);
    };
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("mousedown", clique);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("mousedown", clique);
      document.removeEventListener("keydown", tecla);
    };
  }, [aberto]);

  if (!usuario) return <header className="barra-superior" />;

  return (
    <header className="barra-superior">
      <div className="menu-usuario" ref={menu}>
        <button
          className="gatilho"
          aria-haspopup="menu"
          aria-expanded={aberto}
          onClick={() => setAberto((a) => !a)}
        >
          <Avatar nome={usuario.nome} url={usuario.avatar_url} iniciais={usuario.avatar_iniciais} />
          <span className="identificacao">
            <strong>{usuario.nome}</strong>
            {usuario.cargo && <small>{usuario.cargo}</small>}
          </span>
          <ChevronDown size={16} className="seta" />
        </button>

        {aberto && (
          <div className="cartao lista" role="menu">
            <div className="quem">
              <Avatar
                nome={usuario.nome}
                url={usuario.avatar_url}
                iniciais={usuario.avatar_iniciais}
                tamanho={40}
              />
              <div>
                <strong>{usuario.nome}</strong>
                <small>{usuario.email}</small>
              </div>
            </div>
            <Link role="menuitem" className="item" to="/minha-conta" onClick={() => setAberto(false)}>
              <UserRound size={16} />
              Minha conta
            </Link>
            <button role="menuitem" className="item" onClick={() => void sair()}>
              <LogOut size={16} />
              Sair
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
