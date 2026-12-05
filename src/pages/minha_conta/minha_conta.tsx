import { errosDosCampos, mensagemDeErro } from "@/shared";
import { Bell, Camera, Laptop, LogOut, Smartphone, Trash2 } from "lucide-react";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";

import { useSessao } from "@/auth/use_sessao";
import { Avatar } from "@/components/avatar/avatar";
import { Confirmacao } from "@/components/confirmacao/confirmacao";
import { formatarQuando, formatarTelefone } from "@/utils/formatar";

import {
  useEncerrarOutrasSessoes,
  useEncerrarSessao,
  useEnviarAvatar,
  useMinhaConta,
  useRemoverAvatar,
  useSalvarConta,
  useSessoes,
  useTrocarSenha,
  type DadosConta,
  type MinhaConta as Conta,
} from "./minha_conta_api";

import "./minha_conta.css";

const AVATAR_MAX_MB = 5;
const AVATAR_TIPOS = "image/jpeg,image/png,image/webp";

/** /minha-conta: o próprio usuário edita os dados, a foto e a senha, e vê as sessões abertas. */
export function MinhaConta() {
  const { data: conta, isPending, error } = useMinhaConta();

  return (
    <div className="pagina-minha-conta">
      <div className="cabecalho-pagina">
        <div>
          <h1>Minha conta</h1>
          <p>Seus dados, sua foto, sua senha e os aparelhos conectados.</p>
        </div>
      </div>

      {isPending && <p className="carregando">Carregando…</p>}
      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar os seus dados.")}
        </div>
      )}
      {conta && (
        <>
          <CartaoFoto conta={conta} />
          <DadosPessoais key={conta.id} conta={conta} />
          <AlterarSenha />
          <Avisos />
          <SessoesAtivas />
        </>
      )}
    </div>
  );
}

// ---------- Foto ----------

function CartaoFoto({ conta }: { conta: Conta }) {
  const { atualizarUsuario } = useSessao();
  const entrada = useRef<HTMLInputElement>(null);
  const enviar = useEnviarAvatar();
  const remover = useRemoverAvatar();
  const [erro, setErro] = useState<string | null>(null);
  const ocupado = enviar.isPending || remover.isPending;

  function aoAtualizar(nova: Conta) {
    atualizarUsuario({ avatar_url: nova.avatar_url, avatar_iniciais: nova.avatar_iniciais });
  }

  function escolher(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = ""; // permite escolher o mesmo arquivo de novo
    if (!arquivo) return;
    setErro(null);
    if (arquivo.size > AVATAR_MAX_MB * 1024 * 1024) {
      setErro(`A imagem pode ter no máximo ${AVATAR_MAX_MB} MB.`);
      return;
    }
    enviar.mutate(arquivo, {
      onSuccess: aoAtualizar,
      onError: (e) => setErro(errosDosCampos(e).arquivo ?? mensagemDeErro(e)),
    });
  }

  return (
    <section className="cartao bloco foto">
      <Avatar nome={conta.nome} url={conta.avatar_url} iniciais={conta.avatar_iniciais} tamanho={88} />
      <div className="quem">
        <h2>{conta.nome}</h2>
        <p>
          {conta.cargo || "Sem cargo informado"}
          {conta.is_staff && <span className="etiqueta destaque">Administrador</span>}
        </p>
        <div className="acoes-foto">
          <input ref={entrada} type="file" accept={AVATAR_TIPOS} hidden onChange={escolher} />
          <button
            type="button"
            className="botao botao-secundario"
            disabled={ocupado}
            onClick={() => entrada.current?.click()}
          >
            <Camera size={16} />
            {enviar.isPending ? "Enviando…" : conta.avatar_url ? "Trocar foto" : "Colocar foto"}
          </button>
          {conta.avatar_url && (
            <button
              type="button"
              className="botao-link perigo"
              disabled={ocupado}
              onClick={() => remover.mutate(undefined, { onSuccess: aoAtualizar })}
            >
              <Trash2 size={14} />
              Remover
            </button>
          )}
        </div>
        <small className="ajuda">
          JPG, PNG ou WebP de até {AVATAR_MAX_MB} MB. Sem foto, aparecem as suas iniciais.
        </small>
        {erro && <span className="erro-campo">{erro}</span>}
      </div>
    </section>
  );
}

// ---------- Dados pessoais ----------

function DadosPessoais({ conta }: { conta: Conta }) {
  const { atualizarUsuario } = useSessao();
  const salvar = useSalvarConta();
  const [dados, setDados] = useState<DadosConta>({
    nome: conta.nome,
    cargo: conta.cargo,
    telefone: conta.telefone,
  });
  const erros = errosDosCampos(salvar.error);
  const alterado =
    dados.nome !== conta.nome || dados.cargo !== conta.cargo || dados.telefone !== conta.telefone;

  function alterar<C extends keyof DadosConta>(campo: C, valor: DadosConta[C]) {
    salvar.reset();
    setDados((atual) => ({ ...atual, [campo]: valor }));
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    salvar.mutate(dados, {
      onSuccess: (nova) => {
        setDados({ nome: nova.nome, cargo: nova.cargo, telefone: nova.telefone });
        atualizarUsuario({ nome: nova.nome, cargo: nova.cargo, avatar_iniciais: nova.avatar_iniciais });
      },
    });
  }

  return (
    <form className="cartao bloco" onSubmit={enviar} noValidate>
      <h2>Dados pessoais</h2>
      <div className="grade">
        <div className="campo largo">
          <label htmlFor="conta-nome">Nome completo</label>
          <input
            id="conta-nome"
            autoComplete="name"
            value={dados.nome}
            onChange={(e) => alterar("nome", e.target.value)}
            aria-invalid={erros.nome ? true : undefined}
          />
          {erros.nome && <span className="erro-campo">{erros.nome}</span>}
        </div>
        <div className="campo">
          <label htmlFor="conta-email">E-mail</label>
          <input id="conta-email" value={conta.email} readOnly disabled />
          <span className="ajuda">Para trocar o e-mail, fale com o administrador.</span>
        </div>
        <div className="campo">
          <label htmlFor="conta-login">Login</label>
          <input id="conta-login" value={conta.username} readOnly disabled />
          <span className="ajuda">Para trocar o login, fale com o administrador.</span>
        </div>
        <div className="campo">
          <label htmlFor="conta-cargo">Cargo</label>
          <input
            id="conta-cargo"
            autoComplete="organization-title"
            value={dados.cargo}
            onChange={(e) => alterar("cargo", e.target.value)}
          />
          {erros.cargo && <span className="erro-campo">{erros.cargo}</span>}
        </div>
        <div className="campo">
          <label htmlFor="conta-telefone">Celular</label>
          <input
            id="conta-telefone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="(31) 99999-9999"
            value={dados.telefone}
            onChange={(e) => alterar("telefone", formatarTelefone(e.target.value))}
          />
          {erros.telefone && <span className="erro-campo">{erros.telefone}</span>}
        </div>
      </div>
      <div className="rodape">
        {salvar.isSuccess && <span className="sucesso">Alterações salvas.</span>}
        {salvar.error && !Object.keys(erros).length && (
          <span className="erro-campo">{mensagemDeErro(salvar.error)}</span>
        )}
        <button className="botao botao-primario" type="submit" disabled={!alterado || salvar.isPending}>
          {salvar.isPending ? "Salvando…" : "Salvar alterações"}
        </button>
      </div>
    </form>
  );
}

// ---------- Senha ----------

function AlterarSenha() {
  const trocar = useTrocarSenha();
  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [naoConfere, setNaoConfere] = useState(false);
  const erros = errosDosCampos(trocar.error);

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    setNaoConfere(nova !== confirmacao);
    if (nova !== confirmacao) return;
    trocar.mutate(
      { senha_atual: atual, nova_senha: nova },
      {
        onSuccess: () => {
          setAtual("");
          setNova("");
          setConfirmacao("");
        },
      },
    );
  }

  return (
    <form className="cartao bloco" onSubmit={enviar} noValidate>
      <h2>Alterar senha</h2>
      {/* Campo oculto para o gerenciador de senhas saber de qual conta é a senha. */}
      <input type="text" autoComplete="username" hidden readOnly value="" />
      <div className="grade">
        <div className="campo largo">
          <label htmlFor="senha-atual">Senha atual</label>
          <input
            id="senha-atual"
            type="password"
            autoComplete="current-password"
            value={atual}
            onChange={(e) => setAtual(e.target.value)}
            aria-invalid={erros.senha_atual ? true : undefined}
          />
          {erros.senha_atual && <span className="erro-campo">{erros.senha_atual}</span>}
        </div>
        <div className="campo">
          <label htmlFor="senha-nova">Nova senha</label>
          <input
            id="senha-nova"
            type="password"
            autoComplete="new-password"
            value={nova}
            onChange={(e) => setNova(e.target.value)}
            aria-invalid={erros.nova_senha ? true : undefined}
          />
          {erros.nova_senha && <span className="erro-campo">{erros.nova_senha}</span>}
        </div>
        <div className="campo">
          <label htmlFor="senha-confirmacao">Confirmar nova senha</label>
          <input
            id="senha-confirmacao"
            type="password"
            autoComplete="new-password"
            value={confirmacao}
            onChange={(e) => setConfirmacao(e.target.value)}
            aria-invalid={naoConfere ? true : undefined}
          />
          {naoConfere && <span className="erro-campo">As senhas não conferem.</span>}
        </div>
      </div>
      <p className="ajuda">
        Mínimo de 8 caracteres. Não pode ser só números, nem uma senha comum, nem parecida com o seu nome ou
        e-mail. Ao trocar, os outros aparelhos são desconectados.
      </p>
      <div className="rodape">
        {trocar.isSuccess && (
          <span className="sucesso">Senha alterada. Os outros aparelhos foram desconectados.</span>
        )}
        {trocar.error && !Object.keys(erros).length && (
          <span className="erro-campo">{mensagemDeErro(trocar.error)}</span>
        )}
        <button
          className="botao botao-primario"
          type="submit"
          disabled={!atual || !nova || !confirmacao || trocar.isPending}
        >
          {trocar.isPending ? "Alterando…" : "Alterar senha"}
        </button>
      </div>
    </form>
  );
}

// ---------- Avisos (em breve) ----------

function Avisos() {
  return (
    <section className="cartao bloco avisos">
      <div className="titulo-bloco">
        <h2>Me avisar quando</h2>
        <span className="etiqueta neutra">Em breve</span>
      </div>
      <p className="em-breve">
        <Bell size={18} />
        Aqui você vai escolher quais avisos quer receber. Eles vão aparecer no sino, no topo da tela.
      </p>
    </section>
  );
}

// ---------- Sessões ----------

function SessoesAtivas() {
  const { data: sessoes, isPending, error } = useSessoes();
  const encerrar = useEncerrarSessao();
  const encerrarOutras = useEncerrarOutrasSessoes();
  const [confirmando, setConfirmando] = useState(false);
  const outras = sessoes?.filter((s) => !s.atual).length ?? 0;

  return (
    <section className="cartao bloco sessoes">
      <div className="titulo-bloco">
        <h2>Sessões ativas</h2>
        <button
          type="button"
          className="botao botao-secundario"
          disabled={outras === 0 || encerrarOutras.isPending}
          onClick={() => setConfirmando(true)}
        >
          <LogOut size={16} />
          Sair das outras sessões
        </button>
      </div>

      {isPending && <p className="carregando">Carregando…</p>}
      {error && <span className="erro-campo">{mensagemDeErro(error)}</span>}

      <ul>
        {sessoes?.map((sessao) => {
          const Icone = /iPhone|Android/.test(sessao.aparelho) ? Smartphone : Laptop;
          return (
            <li key={sessao.id}>
              <Icone size={20} className="icone" />
              <div className="descricao">
                <strong>{sessao.aparelho}</strong>
                <small>
                  Entrou {formatarQuando(sessao.criada_em)}
                  {sessao.ip && ` · IP ${sessao.ip}`}
                </small>
              </div>
              {sessao.atual ? (
                <span className="etiqueta sucesso">Esta sessão</span>
              ) : (
                <button
                  type="button"
                  className="botao-link perigo"
                  disabled={encerrar.isPending}
                  onClick={() => encerrar.mutate(sessao.id)}
                >
                  Encerrar
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <Confirmacao
        aberta={confirmando}
        titulo="Sair das outras sessões"
        textoConfirmar="Sair das outras"
        tipo="perigo"
        processando={encerrarOutras.isPending}
        erro={encerrarOutras.error ? mensagemDeErro(encerrarOutras.error) : null}
        aoConfirmar={() => encerrarOutras.mutate(undefined, { onSuccess: () => setConfirmando(false) })}
        aoCancelar={() => {
          setConfirmando(false);
          encerrarOutras.reset();
        }}
      >
        <p>
          Os outros {outras === 1 ? "aparelho vai" : `${outras} aparelhos vão`} precisar entrar de novo. Este
          aparelho continua conectado.
        </p>
      </Confirmacao>
    </section>
  );
}
