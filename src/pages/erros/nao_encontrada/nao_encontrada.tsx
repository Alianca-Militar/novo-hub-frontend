import { Link } from "react-router";

import "./nao_encontrada.css";

export function NaoEncontrada() {
  return (
    <div className="pagina-nao-encontrada">
      <h1>Página não encontrada</h1>
      <p>O endereço acessado não existe ou foi movido.</p>
      <Link className="botao botao-secundario" to="/">
        Voltar para o início
      </Link>
    </div>
  );
}
