import { errosDosCampos, mensagemDeErro } from "@/shared";
import { ArrowLeft, History, Mail, ShieldCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { useSessao } from "@/auth/use_sessao";
import { Avatar } from "@/components/avatar/avatar";
import { formatarDataHora } from "@/components/datepicker/datas";
import { useLojasAdmin } from "@/admin/lojas/lojas_api";
import { useSetores } from "@/pages/cadastros/setores/setores_api";
import { formatarTelefone } from "@/utils/formatar";

import {
  sugerirLogin,
  useEnviarLinkSenha,
  useSalvarUsuario,
  useUsuario,
  type DadosUsuario,
  type UsuarioAdmin,
} from "../usuarios_api";

import { PermissoesModulos } from "./permissoes_modulos";

import "./usuario_form.css";

const VAZIO: DadosUsuario = {
  nome: "",
  username: "",
  email: "",
  cargo: "",
  telefone: "",
  is_active: true,
  is_staff: false,
  mfa_obrigatorio: false,
  google_habilitado: false,
  setores: [],
  lojas: [],
};

/** /admin/usuarios/novo (criar) e /admin/usuarios/:id (editar). */
export function UsuarioForm() {
  const { id } = useParams();
  const idNumero = id ? Number(id) : undefined;
  const { data: usuario, isPending, error } = useUsuario(idNumero);

  if (idNumero === undefined) return <Formulario />;

  return (
    <div className="pagina-usuario-form">
      {isPending && <p className="carregando">Carregando…</p>}
      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Usuário não encontrado.")}
        </div>
      )}
      {usuario && <Formulario key={usuario.id} usuario={usuario} />}
    </div>
  );
}

function Formulario({ usuario }: { usuario?: UsuarioAdmin }) {
  const navegar = useNavigate();
  const { usuario: eu } = useSessao();
  const editando = usuario !== undefined;
  const souEu = editando && usuario.id === eu?.id;

  const [dados, setDados] = useState<DadosUsuario>(() =>
    usuario
      ? {
          nome: usuario.nome,
          username: usuario.username,
          email: usuario.email,
          cargo: usuario.cargo,
          telefone: usuario.telefone,
          is_active: usuario.is_active,
          is_staff: usuario.is_staff,
          mfa_obrigatorio: usuario.mfa_obrigatorio,
          google_habilitado: usuario.google_habilitado,
          setores: usuario.setores,
          lojas: usuario.lojas,
        }
      : VAZIO,
  );
  // No cadastro, o login acompanha o nome (primeiro.ultimo) até o admin editar o login na mão.
  const [loginManual, setLoginManual] = useState(editando);

  const { data: setores } = useSetores();
  const { data: lojas } = useLojasAdmin();
  const salvar = useSalvarUsuario(usuario?.id);
  const enviarLink = useEnviarLinkSenha();
  const erros = errosDosCampos(salvar.error);
  const erroGeral = salvar.error && Object.keys(erros).length === 0 ? mensagemDeErro(salvar.error) : null;

  useEffect(() => {
    if (loginManual) return;
    const nome = dados.nome.trim();
    const controle = new AbortController();
    const espera = setTimeout(() => {
      if (!nome) {
        setDados((atual) => ({ ...atual, username: "" }));
        return;
      }
      sugerirLogin(nome, undefined, controle.signal)
        .then(({ login }) => setDados((atual) => ({ ...atual, username: login })))
        .catch(() => {}); // sem sugestão, o admin digita
    }, 300);
    return () => {
      clearTimeout(espera);
      controle.abort();
    };
  }, [dados.nome, loginManual]);

  function alterar<C extends keyof DadosUsuario>(campo: C, valor: DadosUsuario[C]) {
    setDados((atual) => ({ ...atual, [campo]: valor }));
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    // Ao criar, vai para a tela do usuário para marcar as permissões.
    salvar.mutate(dados, {
      onSuccess: (salvo) => navegar(editando ? "/admin/usuarios" : `/admin/usuarios/${salvo.id}`),
    });
  }

  function propsErro(campo: string) {
    return erros[campo] ? { "aria-invalid": true, "aria-describedby": `erro-${campo}` } : {};
  }

  function erroCampo(campo: string) {
    return erros[campo] ? (
      <span id={`erro-${campo}`} className="erro-campo">
        {erros[campo]}
      </span>
    ) : null;
  }

  return (
    <div className="pagina-usuario-form">
      <Link className="voltar" to="/admin/usuarios">
        <ArrowLeft size={16} />
        Usuários
      </Link>

      <div className="cabecalho-pagina">
        <div className="identidade">
          <Avatar nome={dados.nome} url={usuario?.avatar_url} tamanho={56} />
          <div>
            <h1>{editando ? usuario.nome : "Novo usuário"}</h1>
            {editando ? (
              <p>
                Cadastrado em {formatarDataHora(usuario.date_joined)} · Último acesso:{" "}
                {formatarDataHora(usuario.last_login) || "nunca entrou"}
              </p>
            ) : (
              <p>O usuário recebe um e-mail para criar a própria senha.</p>
            )}
          </div>
        </div>
        {editando && (
          <Link
            className="botao botao-secundario"
            to={`/admin/logs?${new URLSearchParams({
              entidade: "Usuário",
              entidade_id: String(usuario.id),
              titulo: usuario.nome,
            })}`}
          >
            <History size={16} />
            Histórico
          </Link>
        )}
      </div>

      <form className="cartao formulario" onSubmit={enviar} noValidate>
        {erroGeral && (
          <div className="alerta-erro" role="alert">
            {erroGeral}
          </div>
        )}

        <section>
          <h2>Dados</h2>
          <div className="grade">
            <div className="campo largo">
              <label htmlFor="nome">Nome completo</label>
              <input
                id="nome"
                autoFocus={!editando}
                value={dados.nome}
                onChange={(e) => alterar("nome", e.target.value)}
                {...propsErro("nome")}
              />
              {erroCampo("nome")}
            </div>
            <div className="campo">
              <label htmlFor="email">E-mail</label>
              <input
                id="email"
                name="email-do-usuario"
                type="email"
                autoComplete="off"
                value={dados.email}
                onChange={(e) => alterar("email", e.target.value)}
                {...propsErro("email")}
              />
              {erroCampo("email")}
            </div>
            <div className="campo">
              <label htmlFor="login">Login</label>
              {/* id/name diferentes de "username" e marcação manual só por teclado: senão o
                  preenchimento automático do navegador põe o login salvo e trava a sugestão. */}
              <input
                id="login"
                name="login-do-usuario"
                autoComplete="off"
                spellCheck={false}
                value={dados.username}
                onKeyDown={(e) => {
                  if (e.key.length === 1 || e.key === "Backspace" || e.key === "Delete") setLoginManual(true);
                }}
                onPaste={() => setLoginManual(true)}
                onChange={(e) => alterar("username", e.target.value)}
                {...propsErro("username")}
              />
              <span className="ajuda">
                {loginManual
                  ? "O usuário entra com o login ou com o e-mail."
                  : "Preenchido pelo nome (primeiro.último). Você pode alterar."}
              </span>
              {erroCampo("username")}
            </div>
            <div className="campo">
              <label htmlFor="cargo">
                Cargo <span className="opcional">(opcional)</span>
              </label>
              <input id="cargo" value={dados.cargo} onChange={(e) => alterar("cargo", e.target.value)} />
              {erroCampo("cargo")}
            </div>
            <div className="campo">
              <label htmlFor="telefone">
                Telefone <span className="opcional">(opcional)</span>
              </label>
              <input
                id="telefone"
                type="tel"
                inputMode="numeric"
                placeholder="(31) 99999-9999"
                value={dados.telefone}
                onChange={(e) => alterar("telefone", formatarTelefone(e.target.value))}
                {...propsErro("telefone")}
              />
              {erroCampo("telefone")}
            </div>
          </div>
        </section>

        <section>
          <h2>Acesso</h2>
          <label className="campo-check">
            <input
              type="checkbox"
              checked={dados.is_active}
              disabled={souEu}
              onChange={(e) => alterar("is_active", e.target.checked)}
            />
            <span>
              Usuário ativo
              <small>
                {souEu
                  ? "Você não pode desativar a sua própria conta."
                  : "Desativado, o usuário não entra mais, mas o histórico dele fica preservado."}
              </small>
            </span>
          </label>
          <label className="campo-check">
            <input
              type="checkbox"
              checked={dados.is_staff}
              disabled={souEu}
              onChange={(e) => alterar("is_staff", e.target.checked)}
            />
            <span>
              Administrador
              <small>
                {souEu
                  ? "Você não pode remover o seu próprio acesso de administrador."
                  : "Acessa a área de Administração (usuários, lojas, integrações, logs e configurações)."}
              </small>
            </span>
          </label>
          {erroCampo("is_active")}
          {erroCampo("is_staff")}
        </section>

        <section>
          <h2>Coletor</h2>
          <p className="ajuda-secao">
            Setores onde a pessoa bipa. Ao entrar no coletor, ela escolhe entre esses setores (se for um só,
            entra direto). Administrador vê todos.
          </p>
          <div className="setores-coletor">
            {setores
              ?.filter((s) => s.ativo || dados.setores.includes(s.id))
              .map((s) => (
                <label key={s.id} className="opcao-setor">
                  <input
                    type="checkbox"
                    checked={dados.setores.includes(s.id)}
                    onChange={(e) =>
                      alterar(
                        "setores",
                        e.target.checked
                          ? [...dados.setores, s.id]
                          : dados.setores.filter((id) => id !== s.id),
                      )
                    }
                  />
                  {s.nome}
                  {s.ativo ? "" : " (inativo)"}
                </label>
              ))}
          </div>
          {erroCampo("setores")}
        </section>

        <section>
          <h2>Lojas</h2>
          <p className="ajuda-secao">
            Lojas que a pessoa enxerga em Comercial › Lojas (pedidos para a fábrica). Com uma só, entra direto
            nela. Administrador vê todas. A permissão do módulo continua na matriz abaixo.
          </p>
          <div className="setores-coletor">
            {lojas?.length === 0 && (
              <span className="ajuda">Nenhuma loja cadastrada (Administração › Lojas).</span>
            )}
            {lojas
              ?.filter((l) => l.ativa || dados.lojas.includes(l.id))
              .map((l) => (
                <label key={l.id} className="opcao-setor">
                  <input
                    type="checkbox"
                    checked={dados.lojas.includes(l.id)}
                    onChange={(e) =>
                      alterar(
                        "lojas",
                        e.target.checked ? [...dados.lojas, l.id] : dados.lojas.filter((id) => id !== l.id),
                      )
                    }
                  />
                  {l.nome}
                  {l.ativa ? "" : " (inativa)"}
                </label>
              ))}
          </div>
          {erroCampo("lojas")}
        </section>

        <section>
          <h2>Segurança</h2>
          <label className="campo-check">
            <input
              type="checkbox"
              checked={dados.mfa_obrigatorio}
              onChange={(e) => alterar("mfa_obrigatorio", e.target.checked)}
            />
            <span>
              Exigir MFA (verificação em duas etapas)
              <small>O usuário vai ser obrigado a configurar o MFA para entrar.</small>
            </span>
            {editando && (
              <span className={`etiqueta ${usuario.mfa_ativo ? "sucesso" : "neutra"}`}>
                {usuario.mfa_ativo ? "MFA configurado" : "MFA não configurado"}
              </span>
            )}
          </label>
          <label className="campo-check">
            <input
              type="checkbox"
              checked={dados.google_habilitado}
              onChange={(e) => alterar("google_habilitado", e.target.checked)}
            />
            <span>
              Permitir entrar com a conta Google
              <small>
                {editando && usuario.google_vinculado && !dados.google_habilitado
                  ? "Ao salvar, a conta Google vinculada é desconectada."
                  : "O usuário poderá vincular a conta Google e entrar com ela."}
              </small>
            </span>
            {editando && (
              <span className={`etiqueta ${usuario.google_vinculado ? "sucesso" : "neutra"}`}>
                {usuario.google_vinculado ? "Google vinculado" : "Google não vinculado"}
              </span>
            )}
          </label>
        </section>

        <section>
          <h2>Senha</h2>
          {!editando ? (
            <p className="aviso-senha">
              <Mail size={16} />
              Ao criar, o usuário recebe um e-mail com o link para cadastrar a própria senha (vale por 72
              horas).
            </p>
          ) : (
            <div className="linha-senha">
              <span className={`etiqueta ${usuario.senha_definida ? "sucesso" : "destaque"}`}>
                {usuario.senha_definida ? "Senha criada" : "Convite pendente"}
              </span>
              <button
                type="button"
                className="botao botao-secundario"
                disabled={!usuario.is_active || enviarLink.isPending}
                onClick={() => enviarLink.mutate(usuario.id)}
              >
                <ShieldCheck size={16} />
                {enviarLink.isPending
                  ? "Enviando…"
                  : usuario.senha_definida
                    ? "Enviar link para redefinir a senha"
                    : "Reenviar convite"}
              </button>
              {enviarLink.isSuccess && <span className="enviado">E-mail enviado para {usuario.email}.</span>}
              {enviarLink.error && <span className="erro-campo">{mensagemDeErro(enviarLink.error)}</span>}
            </div>
          )}
        </section>

        <div className="botoes">
          <Link className="botao botao-secundario" to="/admin/usuarios">
            Cancelar
          </Link>
          <button className="botao botao-primario" type="submit" disabled={salvar.isPending}>
            {salvar.isPending ? "Salvando…" : editando ? "Salvar alterações" : "Criar e enviar convite"}
          </button>
        </div>
      </form>

      <div className="cartao formulario">
        {editando ? (
          <PermissoesModulos usuario={usuario} />
        ) : (
          <section>
            <h2>Permissões por módulo</h2>
            <p className="aviso-senha">Depois de criar o usuário, você marca aqui o que ele pode acessar.</p>
          </section>
        )}
      </div>
    </div>
  );
}
