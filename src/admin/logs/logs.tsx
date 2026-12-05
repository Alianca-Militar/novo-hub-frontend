import { mensagemDeErro } from "@/shared";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { useSearchParams } from "react-router";

import { Datepicker } from "@/components/datepicker/datepicker";
import { formatarDataHora } from "@/components/datepicker/datas";

import {
  ACOES_AUDITORIA,
  POR_PAGINA,
  useAuditoria,
  type AcaoAuditoria,
  type RegistroAuditoria,
} from "./logs_api";

import "./logs.css";

/** Cor da etiqueta por tipo de ação. */
const TOM: Partial<Record<AcaoAuditoria, string>> = {
  criar: "sucesso",
  excluir: "perigo",
  login_falhou: "perigo",
  permissoes: "destaque",
  senha: "destaque",
};

export function AdminLogs() {
  // Histórico de um registro específico chega pela URL (ex.: botão "Histórico" do usuário).
  const [parametros, setParametros] = useSearchParams();
  const entidade = parametros.get("entidade") ?? "";
  const entidadeId = parametros.get("entidade_id") ?? "";
  const titulo = parametros.get("titulo") ?? "";

  const [busca, setBusca] = useState("");
  const [acao, setAcao] = useState<AcaoAuditoria | "">("");
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");
  const [pagina, setPagina] = useState(1);
  const buscaAdiada = useDeferredValue(busca);

  const { data, isPending, isFetching, error } = useAuditoria({
    busca: buscaAdiada,
    acao,
    de,
    ate,
    entidade,
    entidade_id: entidadeId,
    pagina,
  });
  const totalPaginas = data ? Math.max(1, Math.ceil(data.count / POR_PAGINA)) : 1;

  /** Qualquer filtro novo volta para a primeira página. */
  function filtrar<T>(definir: (valor: T) => void) {
    return (valor: T) => {
      definir(valor);
      setPagina(1);
    };
  }

  return (
    <div className="pagina-admin-logs">
      <div className="cabecalho-pagina">
        <div>
          <h1>Logs</h1>
          <p>Auditoria: quem fez o quê e quando. Os registros não podem ser alterados nem apagados.</p>
        </div>
      </div>

      {entidade && (
        <div className="filtro-entidade">
          Histórico de <strong>{titulo || `${entidade} #${entidadeId}`}</strong>
          <button
            type="button"
            className="botao-link"
            onClick={() => {
              setParametros({}, { replace: true });
              setPagina(1);
            }}
          >
            <X size={14} />
            Ver todos
          </button>
        </div>
      )}

      <div className="filtros">
        <label className="busca">
          <Search size={16} />
          <input
            type="search"
            placeholder="Buscar por quem, descrição ou IP"
            value={busca}
            onChange={(e) => filtrar(setBusca)(e.target.value)}
          />
        </label>
        <select
          aria-label="Ação"
          value={acao}
          onChange={(e) => filtrar(setAcao)(e.target.value as AcaoAuditoria | "")}
        >
          <option value="">Todas as ações</option>
          {ACOES_AUDITORIA.map((a) => (
            <option key={a.valor} value={a.valor}>
              {a.rotulo}
            </option>
          ))}
        </select>
        <Datepicker rotulo="De" valor={de} aoMudar={filtrar(setDe)} max={ate || undefined} />
        <Datepicker rotulo="Até" valor={ate} aoMudar={filtrar(setAte)} min={de || undefined} />
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar os logs.")}
        </div>
      )}

      <div className={`cartao tabela-rolagem${isFetching ? " atualizando" : ""}`}>
        <table className="tabela">
          <thead>
            <tr>
              <th>Quando</th>
              <th>Quem</th>
              <th>Ação</th>
              <th>O quê</th>
              <th>Detalhes</th>
              <th>IP</th>
            </tr>
          </thead>
          <tbody>
            {isPending && (
              <tr>
                <td className="vazio" colSpan={6}>
                  Carregando…
                </td>
              </tr>
            )}
            {data?.results.length === 0 && (
              <tr>
                <td className="vazio" colSpan={6}>
                  Nenhum registro encontrado.
                </td>
              </tr>
            )}
            {data?.results.map((r) => (
              <tr key={r.id}>
                <td className="quando">{formatarDataHora(r.quando)}</td>
                <td>{r.usuario_nome || <span className="sistema">Sistema</span>}</td>
                <td>
                  <span className={`etiqueta ${TOM[r.acao] ?? "neutra"}`}>{r.acao_rotulo}</span>
                </td>
                <td>
                  <span className="entidade">{r.entidade}</span>
                  {r.descricao && <span className="descricao">{r.descricao}</span>}
                </td>
                <td>
                  <Detalhes registro={r} />
                </td>
                <td className="ip" title={r.user_agent}>
                  {r.ip ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data && data.count > POR_PAGINA && (
        <div className="paginacao">
          <span>
            {data.count} registros · página {pagina} de {totalPaginas}
          </span>
          <button
            type="button"
            className="botao botao-secundario botao-pequeno"
            disabled={!data.previous}
            onClick={() => setPagina((p) => p - 1)}
          >
            <ChevronLeft size={14} />
            Anterior
          </button>
          <button
            type="button"
            className="botao botao-secundario botao-pequeno"
            disabled={!data.next}
            onClick={() => setPagina((p) => p + 1)}
          >
            Próxima
            <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

function Detalhes({ registro }: { registro: RegistroAuditoria }) {
  const itens = Object.entries(registro.alteracoes);
  if (itens.length === 0) return <span className="sistema">—</span>;
  return (
    <ul className="alteracoes">
      {itens.map(([campo, valor]) => (
        <li key={campo}>
          <span className="campo">{campo}:</span>{" "}
          {Array.isArray(valor) && valor.length === 2 ? (
            <>
              <span className="antes">{texto(valor[0])}</span> →{" "}
              <span className="depois">{texto(valor[1])}</span>
            </>
          ) : (
            texto(valor)
          )}
        </li>
      ))}
    </ul>
  );
}

function texto(valor: unknown): string {
  if (valor === null || valor === undefined || valor === "") return "—";
  if (typeof valor === "boolean") return valor ? "Sim" : "Não";
  return String(valor);
}
