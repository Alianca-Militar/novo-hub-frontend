import { errosDosCampos, mensagemDeErro } from "@/shared";
import { Pencil, Plus, Power, RefreshCw } from "lucide-react";
import { useState } from "react";

import { usePermissao } from "@/auth/use_permissao";
import { Confirmacao } from "@/components/confirmacao/confirmacao";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import {
  TELAS,
  useAtivarTv,
  useDesativarTv,
  useEditarTv,
  useReativarTv,
  useTvs,
  type TelaTv,
  type Tv,
} from "./tvs_api";

import "./tvs.css";

/** A TV consulta a cada 15–30 s e grava o acesso no máximo 1× por minuto: até 3 min sem acesso = no ar. */
const MINUTOS_NO_AR = 3;

function ultimoAcesso(tv: Tv) {
  if (!tv.ultimo_acesso) return { texto: "Ainda não abriu", noAr: false };
  const minutos = (Date.now() - new Date(tv.ultimo_acesso).getTime()) / 60_000;
  if (minutos <= MINUTOS_NO_AR) return { texto: "No ar agora", noAr: true };
  const quando = new Date(tv.ultimo_acesso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  return { texto: `Último acesso ${quando}`, noAr: false };
}

function limparCodigo(texto: string) {
  return texto
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
}

/** Cadastros → TVs: as TVs da fábrica em modo quiosque, ativadas pelo código que aparece nelas. */
export function Tvs() {
  const pode = usePermissao("cadastros");
  const { data: tvs, isPending, error } = useTvs();
  const [ativando, setAtivando] = useState(false);
  const [editando, setEditando] = useState<Tv | null>(null);
  const [reativando, setReativando] = useState<Tv | null>(null);
  const [desativando, setDesativando] = useState<Tv | null>(null);

  return (
    <div className="pagina-tvs">
      <div className="topo">
        <p>
          Para ligar uma TV, abra <strong>{window.location.origin}/tv</strong> no navegador dela: aparece um
          código. Clique em Ativar TV e digite o código. A TV fica logada só na tela escolhida, sem usuário,
          até ser desativada aqui.
        </p>
        {pode("criar") && (
          <button className="botao botao-primario" onClick={() => setAtivando(true)}>
            <Plus size={16} />
            Ativar TV
          </button>
        )}
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar as TVs.")}
        </div>
      )}

      <div className="cartao tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th>TV</th>
              <th>Tela</th>
              <th>Situação</th>
              <th className="acoes" aria-label="Ações" />
            </tr>
          </thead>
          <tbody>
            {isPending && (
              <tr>
                <td className="vazio" colSpan={4}>
                  Carregando…
                </td>
              </tr>
            )}
            {tvs?.length === 0 && (
              <tr>
                <td className="vazio" colSpan={4}>
                  Nenhuma TV ativada ainda.
                </td>
              </tr>
            )}
            {tvs?.map((tv) => {
              const acesso = ultimoAcesso(tv);
              return (
                <tr key={tv.id} className={tv.ativo ? "" : "inativo"}>
                  <td className="nome">{tv.nome}</td>
                  <td>{tv.tela_rotulo}</td>
                  <td>
                    {tv.ativo ? (
                      <span className={`situacao${acesso.noAr ? " no-ar" : ""}`}>{acesso.texto}</span>
                    ) : (
                      <span className="situacao">Desativada</span>
                    )}
                  </td>
                  <td className="acoes">
                    {pode("editar") && (
                      <>
                        <button
                          className="botao botao-secundario botao-pequeno"
                          onClick={() => setEditando(tv)}
                        >
                          <Pencil size={14} />
                          Editar
                        </button>
                        <button
                          className="botao botao-secundario botao-pequeno"
                          onClick={() => setReativando(tv)}
                          title={tv.ativo ? "Ligar esta TV em outro aparelho" : "Ligar a TV de novo"}
                        >
                          <RefreshCw size={14} />
                          {tv.ativo ? "Trocar aparelho" : "Reativar"}
                        </button>
                        {tv.ativo && (
                          <button
                            className="botao botao-secundario botao-pequeno"
                            onClick={() => setDesativando(tv)}
                          >
                            <Power size={14} />
                            Desativar
                          </button>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {ativando && <JanelaAtivar aoFechar={() => setAtivando(false)} />}
      {editando && <JanelaEditar key={editando.id} tv={editando} aoFechar={() => setEditando(null)} />}
      {reativando && (
        <JanelaReativar key={reativando.id} tv={reativando} aoFechar={() => setReativando(null)} />
      )}
      {desativando && <JanelaDesativar tv={desativando} aoFechar={() => setDesativando(null)} />}
    </div>
  );
}

function CampoCodigo({
  valor,
  aoMudar,
  erro,
}: {
  valor: string;
  aoMudar: (v: string) => void;
  erro?: string;
}) {
  return (
    <div className="campo">
      <label htmlFor="tv-codigo">Código que aparece na TV</label>
      <input
        id="tv-codigo"
        className="codigo-tv"
        value={valor}
        placeholder="Ex.: K7P2QX"
        autoComplete="off"
        onChange={(e) => aoMudar(limparCodigo(e.target.value))}
        aria-invalid={erro ? true : undefined}
      />
      {erro && <span className="erro-campo">{erro}</span>}
    </div>
  );
}

function CamposTv({
  nome,
  tela,
  aoMudarNome,
  aoMudarTela,
  erros,
}: {
  nome: string;
  tela: TelaTv;
  aoMudarNome: (v: string) => void;
  aoMudarTela: (v: TelaTv) => void;
  erros: Record<string, string>;
}) {
  return (
    <>
      <div className="campo">
        <label htmlFor="tv-nome">Nome</label>
        <input
          id="tv-nome"
          maxLength={60}
          value={nome}
          placeholder="Ex.: TV DO CORTE"
          onChange={(e) => aoMudarNome(e.target.value.toUpperCase())}
          aria-invalid={erros.nome ? true : undefined}
        />
        {erros.nome && <span className="erro-campo">{erros.nome}</span>}
      </div>
      <div className="campo">
        <label htmlFor="tv-tela">Tela</label>
        <select id="tv-tela" value={tela} onChange={(e) => aoMudarTela(e.target.value as TelaTv)}>
          {TELAS.map((t) => (
            <option key={t.valor} value={t.valor}>
              {t.rotulo}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}

function erroGeral(erro: Error | null, erros: Record<string, string>) {
  return erro && Object.keys(erros).length === 0 ? mensagemDeErro(erro) : null;
}

function JanelaAtivar({ aoFechar }: { aoFechar: () => void }) {
  const [codigo, setCodigo] = useState("");
  const [nome, setNome] = useState("");
  const [tela, setTela] = useState<TelaTv>("kanban");
  const ativar = useAtivarTv();
  const erros = errosDosCampos(ativar.error);

  return (
    <JanelaFormulario
      aberta
      titulo="Ativar TV"
      textoSalvar="Ativar"
      processando={ativar.isPending}
      erro={erroGeral(ativar.error, erros)}
      aoSalvar={() => ativar.mutate({ codigo, nome, tela }, { onSuccess: aoFechar })}
      aoFechar={aoFechar}
    >
      <CampoCodigo valor={codigo} aoMudar={setCodigo} erro={erros.codigo} />
      <CamposTv nome={nome} tela={tela} aoMudarNome={setNome} aoMudarTela={setTela} erros={erros} />
    </JanelaFormulario>
  );
}

function JanelaEditar({ tv, aoFechar }: { tv: Tv; aoFechar: () => void }) {
  const [nome, setNome] = useState(tv.nome);
  const [tela, setTela] = useState<TelaTv>(tv.tela);
  const editar = useEditarTv(tv.id);
  const erros = errosDosCampos(editar.error);

  return (
    <JanelaFormulario
      aberta
      titulo={`Editar ${tv.nome}`}
      processando={editar.isPending}
      erro={erroGeral(editar.error, erros)}
      aoSalvar={() => editar.mutate({ nome, tela }, { onSuccess: aoFechar })}
      aoFechar={aoFechar}
    >
      <CamposTv nome={nome} tela={tela} aoMudarNome={setNome} aoMudarTela={setTela} erros={erros} />
      <p className="dica-tv">A TV troca de tela sozinha em até 1 minuto.</p>
    </JanelaFormulario>
  );
}

function JanelaReativar({ tv, aoFechar }: { tv: Tv; aoFechar: () => void }) {
  const [codigo, setCodigo] = useState("");
  const reativar = useReativarTv(tv.id);
  const erros = errosDosCampos(reativar.error);

  return (
    <JanelaFormulario
      aberta
      titulo={tv.ativo ? `Trocar o aparelho da ${tv.nome}` : `Reativar ${tv.nome}`}
      textoSalvar={tv.ativo ? "Trocar aparelho" : "Reativar"}
      processando={reativar.isPending}
      erro={erroGeral(reativar.error, erros)}
      aoSalvar={() => reativar.mutate(codigo, { onSuccess: aoFechar })}
      aoFechar={aoFechar}
    >
      <p className="dica-tv">
        Abra /tv no aparelho e digite o código que aparecer.
        {tv.ativo && " O aparelho atual desta TV sai do ar."}
      </p>
      <CampoCodigo valor={codigo} aoMudar={setCodigo} erro={erros.codigo} />
    </JanelaFormulario>
  );
}

function JanelaDesativar({ tv, aoFechar }: { tv: Tv; aoFechar: () => void }) {
  const desativar = useDesativarTv();
  return (
    <Confirmacao
      aberta
      titulo={`Desativar ${tv.nome}?`}
      textoConfirmar="Desativar"
      tipo="perigo"
      processando={desativar.isPending}
      erro={desativar.error ? mensagemDeErro(desativar.error) : null}
      aoConfirmar={() => desativar.mutate(tv.id, { onSuccess: aoFechar })}
      aoCancelar={aoFechar}
    >
      A TV sai do ar e volta a mostrar um código. Para ligar de novo, use Reativar com o código novo.
    </Confirmacao>
  );
}
