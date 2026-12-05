import { mensagemDeErro } from "@/shared";
import { ShieldCheck } from "lucide-react";
import { useState } from "react";

import {
  ACOES,
  usePermissoes,
  useSalvarPermissoes,
  type Acao,
  type PermissaoModulo,
  type UsuarioAdmin,
} from "../usuarios_api";

import "./permissoes_modulos.css";

const ROTULOS: Record<Acao, string> = {
  visualizar: "Visualizar",
  criar: "Criar",
  editar: "Editar",
  excluir: "Excluir",
  aprovar: "Aprovar",
  exportar: "Exportar",
};

/** Matriz usuário × módulo, com botão próprio de salvar (independente do formulário do usuário). */
export function PermissoesModulos({ usuario }: { usuario: UsuarioAdmin }) {
  const { data, isPending, error } = usePermissoes(usuario.id);

  return (
    <section className="permissoes-modulos">
      <h2>Permissões por módulo</h2>
      {usuario.is_staff ? (
        <p className="aviso">
          <ShieldCheck size={16} />
          Administradores têm acesso total. Este painel não se aplica a eles.
        </p>
      ) : (
        <>
          <p className="ajuda">Defina o que este usuário pode fazer em cada módulo.</p>
          {isPending && <p className="ajuda">Carregando…</p>}
          {error && (
            <div className="alerta-erro" role="alert">
              {mensagemDeErro(error, "Não foi possível carregar as permissões.")}
            </div>
          )}
          {/* key: recomeça a edição quando os dados salvos mudam */}
          {data && <Matriz key={JSON.stringify(data)} usuarioId={usuario.id} salvas={data} />}
        </>
      )}
    </section>
  );
}

function Matriz({ usuarioId, salvas }: { usuarioId: number; salvas: PermissaoModulo[] }) {
  const [linhas, setLinhas] = useState(salvas);
  const salvar = useSalvarPermissoes(usuarioId);
  const alterado = JSON.stringify(linhas) !== JSON.stringify(salvas);

  function marcar(modulo: string, acao: Acao, valor: boolean) {
    salvar.reset();
    setLinhas((atuais) =>
      atuais.map((linha) => {
        if (linha.modulo !== modulo) return linha;
        // Sem visualizar não faz nada; qualquer outra ação já libera visualizar.
        if (acao === "visualizar" && !valor) return semNada(linha);
        return { ...linha, [acao]: valor, ...(valor ? { visualizar: true } : {}) };
      }),
    );
  }

  function marcarTudo(modulo: string, valor: boolean) {
    salvar.reset();
    setLinhas((atuais) =>
      atuais.map((linha) =>
        linha.modulo !== modulo ? linha : valor ? { ...linha, ...todas(true) } : semNada(linha),
      ),
    );
  }

  return (
    <>
      <div className="tabela-rolagem">
        <table className="tabela matriz">
          <thead>
            <tr>
              <th>Módulo</th>
              {ACOES.map((acao) => (
                <th key={acao}>{ROTULOS[acao]}</th>
              ))}
              <th>Tudo</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((linha) => {
              const marcadas = ACOES.filter((acao) => linha[acao]).length;
              return (
                <tr key={linha.modulo}>
                  <th scope="row">{linha.modulo_nome}</th>
                  {ACOES.map((acao) => (
                    <td key={acao}>
                      <input
                        type="checkbox"
                        aria-label={`${ROTULOS[acao]} em ${linha.modulo_nome}`}
                        checked={linha[acao]}
                        onChange={(e) => marcar(linha.modulo, acao, e.target.checked)}
                      />
                    </td>
                  ))}
                  <td>
                    <input
                      type="checkbox"
                      aria-label={`Tudo em ${linha.modulo_nome}`}
                      checked={marcadas === ACOES.length}
                      ref={(el) => {
                        if (el) el.indeterminate = marcadas > 0 && marcadas < ACOES.length;
                      }}
                      onChange={(e) => marcarTudo(linha.modulo, e.target.checked)}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="rodape">
        {salvar.isSuccess && !alterado && <span className="sucesso">Permissões salvas.</span>}
        {salvar.error && <span className="erro-campo">{mensagemDeErro(salvar.error)}</span>}
        <button
          type="button"
          className="botao botao-primario"
          disabled={!alterado || salvar.isPending}
          onClick={() => salvar.mutate(linhas)}
        >
          {salvar.isPending ? "Salvando…" : "Salvar permissões"}
        </button>
      </div>
    </>
  );
}

function todas(valor: boolean): Record<Acao, boolean> {
  return Object.fromEntries(ACOES.map((acao) => [acao, valor])) as Record<Acao, boolean>;
}

function semNada(linha: PermissaoModulo): PermissaoModulo {
  return { ...linha, ...todas(false) };
}
