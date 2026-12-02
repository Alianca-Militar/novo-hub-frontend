import { UserCog } from "lucide-react";

import { EmConstrucao } from "@/components/em_construcao/em_construcao";

import "./usuarios.css";

export function AdminUsuarios() {
  return (
    <div className="pagina-admin-usuarios">
      <EmConstrucao
        titulo="Usuários"
        descricao="Cadastro de usuários, perfis e permissões."
        icone={UserCog}
      />
    </div>
  );
}
