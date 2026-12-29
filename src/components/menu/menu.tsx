import type { Usuario } from "@/shared";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { NavLink, useLocation } from "react-router";

import { secoesVisiveis, type ItemMenu } from "./itens";
import "./menu.css";

export function Menu({ usuario }: { usuario: Usuario }) {
  return (
    <aside className="menu-lateral">
      <div className="marca">
        <span className="logo">GA</span>
        <span>HUB Aliança</span>
      </div>

      <nav>
        {secoesVisiveis(usuario).map((secao, indice) => (
          <div className="secao" key={secao.titulo ?? indice}>
            {secao.titulo && <span className="titulo-secao">{secao.titulo}</span>}
            {secao.itens.map((item) =>
              item.filhos ? (
                <Grupo key={item.caminho} item={item} />
              ) : (
                <Link key={item.caminho} item={item} />
              ),
            )}
          </div>
        ))}
      </nav>
    </aside>
  );
}

function Link({ item: { caminho, rotulo, icone: Icone } }: { item: ItemMenu }) {
  return (
    <NavLink to={caminho} end={caminho === "/"}>
      <Icone size={18} />
      {rotulo}
    </NavLink>
  );
}

/** Grupo com submódulos (ex.: Produção). Sempre começa fechado e só abre no clique; fica destacado quando a
 * página atual é de um submódulo. */
function Grupo({ item }: { item: ItemMenu }) {
  const { pathname } = useLocation();
  const dentro = item.filhos?.some((f) => pathname.startsWith(f.caminho)) ?? false;
  const [aberto, setAberto] = useState(false);
  const Icone = item.icone;

  return (
    <div className={`grupo${dentro ? " ativo" : ""}`}>
      <button type="button" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
        <Icone size={18} />
        {item.rotulo}
        <ChevronDown size={16} className="seta" />
      </button>
      {aberto && (
        <div className="filhos">
          {item.filhos?.map((filho) => (
            <Link key={filho.caminho} item={filho} />
          ))}
        </div>
      )}
    </div>
  );
}
