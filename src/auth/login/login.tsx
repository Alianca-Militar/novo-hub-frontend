import { ErroApi } from "@/shared";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router";

import "../auth.css";
import { useSessao } from "../use_sessao";
import "./login.css";

function mensagemDeErro(erro: unknown): string {
  if (erro instanceof ErroApi) {
    if (erro.status === 401) return "Usuário ou senha inválidos.";
    if (erro.status === 429) return "Muitas tentativas. Aguarde um minuto e tente de novo.";
    return "Não foi possível entrar agora. Tente de novo em instantes.";
  }
  return "Sem conexão com o servidor.";
}

export function Login() {
  const { usuario, entrar } = useSessao();
  const local = useLocation();
  const destino = (local.state as { de?: string } | null)?.de ?? "/";

  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to={destino} replace />;

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await entrar(login.trim(), senha);
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="tela-auth pagina-login">
      <form className="cartao" onSubmit={enviar}>
        <div className="cabecalho">
          <span className="logo">GA</span>
          <h1>HUB Aliança</h1>
          <p>Entre com seu usuário ou e-mail</p>
        </div>

        {erro && (
          <div className="alerta-erro" role="alert">
            {erro}
          </div>
        )}

        <div className="campo">
          <label htmlFor="login">Usuário ou e-mail</label>
          <input
            id="login"
            autoComplete="username"
            autoFocus
            required
            value={login}
            onChange={(e) => setLogin(e.target.value)}
          />
        </div>

        <div className="campo">
          <label htmlFor="senha">Senha</label>
          <input
            id="senha"
            type="password"
            autoComplete="current-password"
            required
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
        </div>

        <Link className="link link-esqueci" to="/esqueci-senha">
          Esqueceu a senha?
        </Link>

        <button className="botao botao-primario" type="submit" disabled={enviando}>
          {enviando ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </div>
  );
}
