import { mensagemDeErro } from "@/shared";
import { RefreshCw } from "lucide-react";
import { useState } from "react";

import { usePermissao } from "@/auth/use_permissao";
import { Busca } from "@/components/busca/busca";

import {
  TIPOS_GRUPO,
  useAtualizarGruposSap,
  useGruposSap,
  useSalvarGruposSap,
  type GrupoSap,
  type TipoGrupo,
} from "../produtos/produtos_api";

import "./grupos_sap.css";

/** Cadastros → Grupos do SAP: de quais grupos de itens o HUB traz os itens, como produto ou matéria-prima. */
export function GruposSap() {
  const { data: grupos, isPending, error } = useGruposSap();
  if (isPending) return <p className="carregando-tela">Carregando…</p>;
  if (error || !grupos) {
    return (
      <div className="alerta-erro" role="alert">
        {mensagemDeErro(error, "Não foi possível carregar os grupos do SAP.")}
      </div>
    );
  }
  // Recomeça as escolhas quando o que está salvo muda.
  const versao = grupos.map((g) => `${g.codigo}:${g.tipo}`).join("|");
  return <ListaGrupos key={versao} grupos={grupos} />;
}

function ListaGrupos({ grupos }: { grupos: GrupoSap[] }) {
  const pode = usePermissao("cadastros");
  const podeEditar = pode("editar");
  const salvar = useSalvarGruposSap();
  const atualizar = useAtualizarGruposSap();
  const [tipos, setTipos] = useState<Record<number, TipoGrupo>>(() =>
    Object.fromEntries(grupos.map((g) => [g.codigo, g.tipo])),
  );
  const [busca, setBusca] = useState("");
  const [salvo, setSalvo] = useState(false);

  const termo = busca.trim().toUpperCase();
  const visiveis = termo
    ? grupos.filter((g) => g.nome.toUpperCase().includes(termo) || String(g.codigo) === termo)
    : grupos;
  const mudados = grupos.filter((g) => tipos[g.codigo] !== g.tipo);
  const passamATrazer = mudados.filter((g) => g.tipo === "" && tipos[g.codigo] !== "").length;
  const contagem = (tipo: TipoGrupo) => grupos.filter((g) => tipos[g.codigo] === tipo).length;

  function definir(codigos: number[], tipo: TipoGrupo) {
    setTipos((atual) => ({ ...atual, ...Object.fromEntries(codigos.map((c) => [c, tipo])) }));
    setSalvo(false);
  }

  function gravar() {
    const enviar = Object.fromEntries(mudados.map((g) => [g.codigo, tipos[g.codigo]]));
    salvar.mutate(enviar, { onSuccess: () => setSalvo(true) });
  }

  const erro = salvar.error ?? atualizar.error;

  return (
    <div className="pagina-grupos-sap">
      <div className="topo">
        <p>
          Escolha de quais grupos de itens do SAP o HUB traz os itens. <strong>Produto</strong> aparece em
          Produtos do SAP para juntar em referências; <strong>Matéria-prima</strong> aparece em
          Matérias-primas. Grupo novo no SAP entra como "Não trazer".
        </p>
        {podeEditar && (
          <button
            type="button"
            className="botao botao-secundario botao-pequeno"
            disabled={atualizar.isPending}
            onClick={() => atualizar.mutate()}
          >
            <RefreshCw size={14} className={atualizar.isPending ? "girando" : ""} />
            Buscar grupos no SAP
          </button>
        )}
      </div>

      <div className="filtros">
        <Busca valor={busca} aoMudar={setBusca} placeholder='Filtrar grupos (ex.: "PA", "MP")' />
        {podeEditar && visiveis.length > 0 && (
          <label className="em-lote">
            {termo ? `Os ${visiveis.length} filtrados:` : "Todos:"}
            <select
              value=""
              onChange={(e) => {
                if (e.target.value)
                  definir(
                    visiveis.map((g) => g.codigo),
                    (e.target.value === "nao" ? "" : e.target.value) as TipoGrupo,
                  );
              }}
            >
              <option value="">trazer como…</option>
              {TIPOS_GRUPO.map((t) => (
                <option key={t.valor || "nao"} value={t.valor || "nao"}>
                  {t.rotulo}
                </option>
              ))}
            </select>
          </label>
        )}
        <span className="contagem">
          {contagem("produto")} produto · {contagem("materia_prima")} matéria-prima · {contagem("")} não
          trazer
        </span>
      </div>

      {erro && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(erro)}
        </div>
      )}

      <div className="cartao tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th className="numero">Cód.</th>
              <th>Grupo no SAP</th>
              <th>Trazer como</th>
              <th className="numero">Itens no HUB</th>
              <th className="numero">Sem referência</th>
            </tr>
          </thead>
          <tbody>
            {grupos.length === 0 && (
              <tr>
                <td className="vazio" colSpan={5}>
                  Nenhum grupo ainda. Clique em <strong>Buscar grupos no SAP</strong>.
                </td>
              </tr>
            )}
            {grupos.length > 0 && visiveis.length === 0 && (
              <tr>
                <td className="vazio" colSpan={5}>
                  Nenhum grupo com esse filtro.
                </td>
              </tr>
            )}
            {visiveis.map((g) => (
              <tr
                key={g.codigo}
                className={`tipo-${tipos[g.codigo] || "nao"}${tipos[g.codigo] !== g.tipo ? " mudado" : ""}`}
              >
                <td className="numero codigo">{g.codigo}</td>
                <td>{g.nome}</td>
                <td>
                  <select
                    aria-label={`Trazer ${g.nome} como`}
                    value={tipos[g.codigo]}
                    disabled={!podeEditar}
                    onChange={(e) => definir([g.codigo], e.target.value as TipoGrupo)}
                  >
                    {TIPOS_GRUPO.map((t) => (
                      <option key={t.valor} value={t.valor}>
                        {t.rotulo}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="numero">{g.produtos || "—"}</td>
                <td className="numero">{g.tipo === "produto" ? g.pendentes || "—" : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {podeEditar && (
        <div className="barra-salvar cartao">
          <span className="estado">
            {mudados.length > 0
              ? passamATrazer > 0
                ? `Ao salvar, o HUB busca no SAP os itens ${passamATrazer === 1 ? "do grupo novo" : `dos ${passamATrazer} grupos novos`}.`
                : `${mudados.length} ${mudados.length === 1 ? "grupo alterado" : "grupos alterados"}, não salvo`
              : salvo
                ? "Salvo."
                : "Nada alterado"}
          </span>
          <button
            type="button"
            className="botao botao-primario"
            disabled={mudados.length === 0 || salvar.isPending}
            onClick={gravar}
          >
            {salvar.isPending ? "Salvando…" : "Salvar"}
          </button>
        </div>
      )}
    </div>
  );
}
