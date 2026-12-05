import { mensagemDeErro } from "@/shared";
import { Pencil, Plus, Search } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Link } from "react-router";

import { useSessao } from "@/auth/use_sessao";
import { Avatar } from "@/components/avatar/avatar";
import { Confirmacao } from "@/components/confirmacao/confirmacao";
import { formatarDataHora } from "@/components/datepicker/datas";
import { Interruptor } from "@/components/interruptor/interruptor";

import { useAlterarStatusUsuario, useUsuarios, type FiltroStatus, type UsuarioAdmin } from "./usuarios_api";

import "./usuarios.css";

const FILTROS: { valor: FiltroStatus; rotulo: string }[] = [
  { valor: "ativos", rotulo: "Ativos" },
  { valor: "inativos", rotulo: "Inativos" },
  { valor: "todos", rotulo: "Todos" },
];

export function AdminUsuarios() {
  const { usuario: eu } = useSessao();
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState<FiltroStatus>("ativos");
  const buscaAdiada = useDeferredValue(busca);
  const { data: usuarios, isPending, error } = useUsuarios({ busca: buscaAdiada, status });

  const [alvo, setAlvo] = useState<UsuarioAdmin | null>(null);
  const alterarStatus = useAlterarStatusUsuario();

  // Reativar é direto; desativar pede confirmação (encerra as sessões do usuário na hora).
  function alternar(u: UsuarioAdmin, ativo: boolean) {
    alterarStatus.reset();
    if (ativo) alterarStatus.mutate({ id: u.id, ativo: true });
    else setAlvo(u);
  }

  function confirmarDesativar() {
    if (!alvo) return;
    alterarStatus.mutate({ id: alvo.id, ativo: false }, { onSuccess: () => setAlvo(null) });
  }

  function fecharConfirmacao() {
    setAlvo(null);
    alterarStatus.reset();
  }

  return (
    <div className="pagina-admin-usuarios">
      <div className="cabecalho-pagina">
        <div>
          <h1>Usuários</h1>
          <p>
            Quem acessa o HUB. Usuários não são excluídos: são desativados, e o histórico fica preservado.
          </p>
        </div>
        <Link className="botao botao-primario" to="/admin/usuarios/novo">
          <Plus size={16} />
          Novo usuário
        </Link>
      </div>

      <div className="filtros">
        <label className="busca">
          <Search size={16} />
          <input
            type="search"
            placeholder="Buscar por nome, login ou e-mail"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </label>
        <div className="seletor-status" role="group" aria-label="Status">
          {FILTROS.map((filtro) => (
            <button
              key={filtro.valor}
              className={status === filtro.valor ? "ativo" : ""}
              aria-pressed={status === filtro.valor}
              onClick={() => setStatus(filtro.valor)}
            >
              {filtro.rotulo}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar os usuários.")}
        </div>
      )}

      {alterarStatus.error && !alvo && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(alterarStatus.error, "Não foi possível reativar o usuário.")}
        </div>
      )}

      <div className="cartao tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Login</th>
              <th>E-mail</th>
              <th>Acesso</th>
              <th>Status</th>
              <th>Último acesso</th>
              <th className="acoes" aria-label="Ações" />
            </tr>
          </thead>
          <tbody>
            {isPending && (
              <tr>
                <td className="vazio" colSpan={7}>
                  Carregando…
                </td>
              </tr>
            )}
            {usuarios?.length === 0 && (
              <tr>
                <td className="vazio" colSpan={7}>
                  Nenhum usuário encontrado.
                </td>
              </tr>
            )}
            {usuarios?.map((u) => (
              <tr key={u.id} className={u.is_active ? "" : "inativo"}>
                <td>
                  <div className="pessoa">
                    <Avatar nome={u.nome} url={u.avatar_url} iniciais={u.avatar_iniciais} />
                    <div>
                      <span className="nome">{u.nome}</span>
                      {u.id === eu?.id && <span className="voce"> (você)</span>}
                      {u.cargo && <small className="cargo">{u.cargo}</small>}
                    </div>
                  </div>
                </td>
                <td>{u.username}</td>
                <td>{u.email}</td>
                <td>
                  {u.is_superuser ? (
                    <span className="etiqueta destaque">Superusuário</span>
                  ) : u.is_staff ? (
                    <span className="etiqueta destaque">Administrador</span>
                  ) : (
                    <span className="etiqueta neutra">Usuário</span>
                  )}
                </td>
                <td>
                  <div className="status">
                    <Interruptor
                      ligado={u.is_active}
                      rotulo={u.is_active ? "Ativo" : "Inativo"}
                      descricao={`${u.nome}: usuário ativo`}
                      desabilitado={u.id === eu?.id || alterarStatus.isPending}
                      dica={u.id === eu?.id ? "Você não pode desativar a sua própria conta." : undefined}
                      aoAlternar={(ativo) => alternar(u, ativo)}
                    />
                    {u.is_active && !u.senha_definida && (
                      <span
                        className="etiqueta destaque"
                        title="Ainda não criou a senha pelo e-mail de convite"
                      >
                        Convite pendente
                      </span>
                    )}
                    {u.mfa_obrigatorio && (
                      <span
                        className="etiqueta"
                        title={u.mfa_ativo ? "MFA configurado" : "MFA ainda não configurado"}
                      >
                        MFA
                      </span>
                    )}
                  </div>
                </td>
                <td className="data">{formatarDataHora(u.last_login) || "Nunca entrou"}</td>
                <td className="acoes">
                  <Link className="botao botao-secundario botao-pequeno" to={`/admin/usuarios/${u.id}`}>
                    <Pencil size={14} />
                    Editar
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Confirmacao
        aberta={alvo !== null}
        titulo="Desativar usuário"
        textoConfirmar="Desativar"
        tipo="perigo"
        processando={alterarStatus.isPending}
        erro={alterarStatus.error ? mensagemDeErro(alterarStatus.error) : null}
        aoConfirmar={confirmarDesativar}
        aoCancelar={fecharConfirmacao}
      >
        <p>
          <strong>{alvo?.nome}</strong> não vai mais conseguir entrar no HUB, e as sessões abertas dele serão
          encerradas agora.
        </p>
        <p>O histórico do usuário continua preservado, e você pode reativá-lo quando quiser.</p>
      </Confirmacao>
    </div>
  );
}
