import { ErroApi } from "@/shared";
import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";

import { api } from "@/api";

import "../auth.css";
import "./redefinir_senha.css";

/**
 * Tela aberta pelo link do e-mail.
 * - /redefinir-senha/:uid/:token → "esqueci a senha"
 * - /criar-senha/:uid/:token     → convite de usuário novo (convite), cria a primeira senha
 */
export function RedefinirSenha({ convite = false }: { convite?: boolean }) {
  const { uid = "", token = "" } = useParams();

  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [errosSenha, setErrosSenha] = useState<string[]>([]);
  const [concluido, setConcluido] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);
    setErrosSenha([]);
    if (senha !== confirmacao) {
      setErro("As senhas não conferem.");
      return;
    }

    setEnviando(true);
    try {
      await (convite ? api.criarSenha : api.redefinirSenha)(uid, token, senha);
      setConcluido(true);
    } catch (e) {
      const dados = e instanceof ErroApi ? (e.dados as { nova_senha?: string[] } | null) : null;
      if (dados?.nova_senha) setErrosSenha(dados.nova_senha);
      else setErro(e instanceof ErroApi ? e.message : "Sem conexão com o servidor.");
    } finally {
      setEnviando(false);
    }
  }

  if (concluido) {
    return (
      <div className="tela-auth pagina-redefinir-senha">
        <div className="cartao cartao-auth">
          <div className="cabecalho">
            <span className="logo">GA</span>
            <h1>{convite ? "Senha criada" : "Senha alterada"}</h1>
          </div>
          <div className="alerta-sucesso">
            {convite
              ? "Tudo pronto! Agora é só entrar com o seu login (ou e-mail) e a senha que você acabou de criar."
              : "Sua senha foi redefinida. Por segurança, as sessões abertas em outros aparelhos foram encerradas."}
          </div>
          <Link className="botao botao-primario" to="/login">
            Ir para o login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="tela-auth pagina-redefinir-senha">
      <form className="cartao" onSubmit={enviar}>
        <div className="cabecalho">
          <span className="logo">GA</span>
          <h1>{convite ? "Bem-vindo ao HUB Aliança" : "Criar senha nova"}</h1>
          <p>
            {convite ? "Crie a sua senha para o primeiro acesso. " : ""}Use pelo menos 8 caracteres,
            misturando letras e números.
          </p>
        </div>

        {erro && (
          <div className="alerta-erro" role="alert">
            {erro}
            {erro.includes("expirado") && (
              <>
                {" "}
                <Link to="/esqueci-senha">Pedir um novo link</Link>
              </>
            )}
          </div>
        )}

        <div className="campo">
          <label htmlFor="senha">{convite ? "Senha" : "Nova senha"}</label>
          <input
            id="senha"
            type="password"
            autoComplete="new-password"
            autoFocus
            required
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
          {errosSenha.length > 0 && (
            <ul className="lista-erros">
              {errosSenha.map((mensagem) => (
                <li key={mensagem}>{mensagem}</li>
              ))}
            </ul>
          )}
        </div>

        <div className="campo">
          <label htmlFor="confirmacao">{convite ? "Confirme a senha" : "Confirme a nova senha"}</label>
          <input
            id="confirmacao"
            type="password"
            autoComplete="new-password"
            required
            value={confirmacao}
            onChange={(e) => setConfirmacao(e.target.value)}
          />
        </div>

        <button className="botao botao-primario" type="submit" disabled={enviando}>
          {enviando ? "Salvando…" : convite ? "Criar senha" : "Salvar nova senha"}
        </button>
      </form>
    </div>
  );
}
