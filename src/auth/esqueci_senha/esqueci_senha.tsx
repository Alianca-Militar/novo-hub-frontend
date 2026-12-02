import { ErroApi } from "@/shared";
import { useState, type FormEvent } from "react";
import { Link } from "react-router";

import { api } from "@/api";

import "../auth.css";
import "./esqueci_senha.css";

export function EsqueciSenha() {
  const [email, setEmail] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await api.esqueciSenha(email.trim());
      setEnviado(true);
    } catch (e) {
      setErro(
        e instanceof ErroApi && e.status === 429
          ? "Muitas tentativas. Aguarde um minuto e tente de novo."
          : "Não foi possível enviar agora. Tente de novo em instantes.",
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="tela-auth pagina-esqueci-senha">
      {enviado ? (
        <div className="cartao cartao-auth">
          <div className="cabecalho">
            <span className="logo">GA</span>
            <h1>Verifique seu e-mail</h1>
          </div>
          <div className="alerta-sucesso">
            Se <strong>{email}</strong> estiver cadastrado, você vai receber um link para criar uma senha
            nova. O link vale por pouco tempo.
          </div>
          <Link className="link" to="/login">
            Voltar para o login
          </Link>
        </div>
      ) : (
        <form className="cartao" onSubmit={enviar}>
          <div className="cabecalho">
            <span className="logo">GA</span>
            <h1>Esqueceu a senha?</h1>
            <p>Informe seu e-mail e enviaremos um link para criar uma senha nova.</p>
          </div>

          {erro && (
            <div className="alerta-erro" role="alert">
              {erro}
            </div>
          )}

          <div className="campo">
            <label htmlFor="email">E-mail</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              autoFocus
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <button className="botao botao-primario" type="submit" disabled={enviando}>
            {enviando ? "Enviando…" : "Enviar link"}
          </button>

          <Link className="link" to="/login">
            Voltar para o login
          </Link>
        </form>
      )}
    </div>
  );
}
