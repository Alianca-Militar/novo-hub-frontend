import { useSessao } from "@/auth/use_sessao";

import "./home.css";

export function Home() {
  const { usuario } = useSessao();

  return (
    <div className="pagina-home">
      <h1>Olá, {usuario?.nome}</h1>
      <p>Bem-vindo ao HUB Aliança. Os módulos aparecem no menu à esquerda conforme forem liberados.</p>
    </div>
  );
}
