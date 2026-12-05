import { Lock } from "lucide-react";
import { Link } from "react-router";

import "./sem_permissao.css";

export function SemPermissao() {
  return (
    <div className="pagina-sem-permissao">
      <Lock size={32} />
      <h1>Sem acesso a esta área</h1>
      <p>Seu usuário não tem permissão para este módulo. Se precisar, peça a liberação a um administrador.</p>
      <Link className="botao botao-secundario" to="/">
        Voltar para o início
      </Link>
    </div>
  );
}
