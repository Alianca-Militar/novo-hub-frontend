import { errosDosCampos, mensagemDeErro } from "@/shared";
import { FolderOpen, Plus, Printer } from "lucide-react";
import { useCallback, useDeferredValue, useState } from "react";

import { usePermissao } from "@/auth/use_permissao";
import { Busca } from "@/components/busca/busca";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";
import { Paginacao } from "@/components/paginacao/paginacao";

import {
  MAXIMO_POR_VEZ,
  POR_PAGINA,
  useCaixa,
  useCaixas,
  useGerarCaixas,
  useLiberarCaixa,
  useSalvarCaixa,
  type Caixa,
  type CaixaDetalhe,
  type FiltrosCaixas,
  type UsoCaixa,
} from "./caixas_api";
import { ImpressaoEtiquetas } from "./etiquetas";

import "./caixas.css";

function dataHora(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

function Situacao({ caixa }: { caixa: Caixa }) {
  if (!caixa.ativo) return <span className="etiqueta neutra">Inativa</span>;
  if (caixa.em_uso) return <span className="etiqueta destaque">Em uso</span>;
  return <span className="etiqueta sucesso">Livre</span>;
}

/**
 * Cadastros → Caixas: caixas reutilizáveis da embalagem. Gera as etiquetas (código de barras), mostra
 * quais estão livres ou em uso e libera à mão a caixa que saiu do fluxo.
 */
export function Caixas() {
  const pode = usePermissao("cadastros");
  const [busca, setBusca] = useState("");
  const [situacao, setSituacao] = useState<FiltrosCaixas["situacao"]>("");
  const [pagina, setPagina] = useState(1);
  const buscaAdiada = useDeferredValue(busca);
  const { data, isPending, isFetching, error } = useCaixas({ busca: buscaAdiada, situacao, pagina });
  const [marcadas, setMarcadas] = useState<Map<number, string>>(new Map());
  const [gerando, setGerando] = useState(false);
  const [aberta, setAberta] = useState<number | null>(null);
  const [imprimir, setImprimir] = useState<string[] | null>(null);
  const terminarImpressao = useCallback(() => setImprimir(null), []);

  const caixas = data?.results ?? [];
  const todasMarcadas = caixas.length > 0 && caixas.every((c) => marcadas.has(c.id));

  function filtrar<T>(definir: (valor: T) => void) {
    return (valor: T) => {
      definir(valor);
      setPagina(1);
    };
  }

  function marcar(lista: Caixa[], ligar: boolean) {
    setMarcadas((atual) => {
      const nova = new Map(atual);
      lista.forEach((c) => (ligar ? nova.set(c.id, c.codigo) : nova.delete(c.id)));
      return nova;
    });
  }

  return (
    <div className="pagina-caixas">
      <div className="topo">
        <p>
          Caixas reutilizáveis da embalagem. Cada uma tem uma etiqueta com código de barras: fica{" "}
          <strong>em uso</strong> quando a embalagem coloca peças nela e volta a ficar <strong>livre</strong>{" "}
          quando o estoque confere.
        </p>
        <div className="acoes-topo">
          {marcadas.size > 0 && (
            <button
              className="botao botao-secundario"
              onClick={() => setImprimir([...marcadas.values()].sort())}
            >
              <Printer size={16} />
              Imprimir {marcadas.size} {marcadas.size === 1 ? "etiqueta" : "etiquetas"}
            </button>
          )}
          {pode("criar") && (
            <button className="botao botao-primario" onClick={() => setGerando(true)}>
              <Plus size={16} />
              Gerar caixas
            </button>
          )}
        </div>
      </div>

      <div className="filtros">
        <Busca valor={busca} aoMudar={filtrar(setBusca)} placeholder="Buscar pelo código ou número" />
        <select
          aria-label="Situação"
          value={situacao}
          onChange={(e) => filtrar(setSituacao)(e.target.value as FiltrosCaixas["situacao"])}
        >
          <option value="">Todas</option>
          <option value="livres">Livres</option>
          <option value="em_uso">Em uso</option>
          <option value="inativas">Inativas</option>
        </select>
        {marcadas.size > 0 && (
          <button className="botao-link" onClick={() => setMarcadas(new Map())}>
            Desmarcar {marcadas.size}
          </button>
        )}
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar as caixas.")}
        </div>
      )}

      <div className={`cartao tabela-rolagem${isFetching ? " atualizando" : ""}`}>
        <table className="tabela">
          <thead>
            <tr>
              <th className="marcar">
                <input
                  type="checkbox"
                  aria-label="Marcar as caixas desta página"
                  checked={todasMarcadas}
                  disabled={caixas.length === 0}
                  onChange={(e) => marcar(caixas, e.target.checked)}
                />
              </th>
              <th>Código</th>
              <th>Situação</th>
              <th>Uso atual</th>
              <th>Observações</th>
              <th className="acoes" aria-label="Ações" />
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
            {data?.count === 0 && (
              <tr>
                <td className="vazio" colSpan={6}>
                  {busca || situacao
                    ? "Nenhuma caixa com esses filtros."
                    : "Nenhuma caixa ainda. Clique em Gerar caixas para criar as etiquetas."}
                </td>
              </tr>
            )}
            {caixas.map((c) => (
              <tr key={c.id} className={c.ativo ? "" : "inativo"}>
                <td className="marcar">
                  <input
                    type="checkbox"
                    aria-label={`Marcar ${c.codigo}`}
                    checked={marcadas.has(c.id)}
                    onChange={(e) => marcar([c], e.target.checked)}
                  />
                </td>
                <td>
                  <code className="codigo">{c.codigo}</code>
                </td>
                <td>
                  <Situacao caixa={c} />
                </td>
                <td>{c.uso_atual ? <ResumoUso uso={c.uso_atual} /> : "—"}</td>
                <td className="observacoes">{c.observacoes || "—"}</td>
                <td className="acoes">
                  <button className="botao botao-secundario botao-pequeno" onClick={() => setAberta(c.id)}>
                    <FolderOpen size={14} />
                    Abrir
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Paginacao
        total={data?.count ?? 0}
        porPagina={POR_PAGINA}
        pagina={pagina}
        aoMudar={setPagina}
        rotulo="caixas"
      />

      {gerando && (
        <JanelaGerar
          aoFechar={() => setGerando(false)}
          aoGerar={(novas) => {
            setMarcadas(new Map(novas.map((c) => [c.id, c.codigo])));
            setImprimir(novas.map((c) => c.codigo));
          }}
        />
      )}

      {aberta !== null && <JanelaCaixa id={aberta} aoFechar={() => setAberta(null)} />}

      {imprimir && <ImpressaoEtiquetas codigos={imprimir} aoTerminar={terminarImpressao} />}
    </div>
  );
}

function ResumoUso({ uso }: { uso: UsoCaixa }) {
  return (
    <span className="resumo-uso">
      {uso.referencia ?? "Sem referência"}
      <small>
        desde {dataHora(uso.aberto_em)}
        {uso.aberto_por && ` · ${uso.aberto_por}`}
      </small>
    </span>
  );
}

function JanelaGerar({ aoFechar, aoGerar }: { aoFechar: () => void; aoGerar: (novas: Caixa[]) => void }) {
  const [quantidade, setQuantidade] = useState("10");
  const gerar = useGerarCaixas();
  const erros = errosDosCampos(gerar.error);
  const erroGeral = gerar.error && Object.keys(erros).length === 0 ? mensagemDeErro(gerar.error) : null;

  return (
    <JanelaFormulario
      aberta
      titulo="Gerar caixas"
      textoSalvar="Gerar e imprimir etiquetas"
      processando={gerar.isPending}
      erro={erroGeral}
      aoSalvar={() =>
        gerar.mutate(Number(quantidade) || 0, {
          onSuccess: (novas) => {
            aoFechar();
            aoGerar(novas);
          },
        })
      }
      aoFechar={aoFechar}
    >
      <p className="ajuda-janela">
        O sistema cria as caixas com os próximos códigos da sequência (CX00001, CX00002…) e abre a impressão
        das etiquetas para colar nelas. Os códigos não se repetem.
      </p>
      <div className="campo">
        <label htmlFor="caixas-quantidade">Quantidade de caixas</label>
        <input
          id="caixas-quantidade"
          inputMode="numeric"
          value={quantidade}
          onChange={(e) => setQuantidade(e.target.value.replace(/\D/g, "").slice(0, 3))}
          aria-invalid={erros.quantidade ? true : undefined}
        />
        <span className="ajuda">De 1 a {MAXIMO_POR_VEZ} por vez.</span>
        {erros.quantidade && <span className="erro-campo">{erros.quantidade}</span>}
      </div>
    </JanelaFormulario>
  );
}

function JanelaCaixa({ id, aoFechar }: { id: number; aoFechar: () => void }) {
  const { data: caixa, error } = useCaixa(id);
  if (error) {
    return (
      <JanelaFormulario
        aberta
        titulo="Caixa"
        erro={mensagemDeErro(error)}
        aoSalvar={aoFechar}
        aoFechar={aoFechar}
      >
        {null}
      </JanelaFormulario>
    );
  }
  if (!caixa) return null;
  return <FormularioCaixa key={caixa.atualizado_em + caixa.em_uso} caixa={caixa} aoFechar={aoFechar} />;
}

function FormularioCaixa({ caixa, aoFechar }: { caixa: CaixaDetalhe; aoFechar: () => void }) {
  const pode = usePermissao("cadastros");
  const podeEditar = pode("editar");
  const [observacoes, setObservacoes] = useState(caixa.observacoes);
  const [ativo, setAtivo] = useState(caixa.ativo);
  const [motivo, setMotivo] = useState("");
  const salvar = useSalvarCaixa(caixa.id);
  const liberar = useLiberarCaixa(caixa.id);
  const erros = { ...errosDosCampos(salvar.error), ...errosDosCampos(liberar.error) };
  const erroGeral =
    (salvar.error &&
      Object.keys(errosDosCampos(salvar.error)).length === 0 &&
      mensagemDeErro(salvar.error)) ||
    (liberar.error &&
      Object.keys(errosDosCampos(liberar.error)).length === 0 &&
      mensagemDeErro(liberar.error)) ||
    null;

  return (
    <JanelaFormulario
      aberta
      titulo={`Caixa ${caixa.codigo}`}
      textoSalvar={podeEditar ? "Salvar" : "Fechar"}
      processando={salvar.isPending}
      erro={erroGeral}
      aoSalvar={() =>
        podeEditar ? salvar.mutate({ observacoes, ativo }, { onSuccess: aoFechar }) : aoFechar()
      }
      aoFechar={aoFechar}
    >
      <div className="situacao-caixa">
        <Situacao caixa={caixa} />
        {caixa.uso_atual && <ResumoUso uso={caixa.uso_atual} />}
      </div>

      {caixa.em_uso && podeEditar && (
        <div className="liberar-caixa">
          <p>
            A caixa é liberada quando o estoque confere. Use a liberação manual só se ela saiu do fluxo
            (voltou vazia, peças retiradas…).
          </p>
          <div className="campo">
            <label htmlFor="caixa-motivo">Motivo da liberação manual</label>
            <div className="linha">
              <input
                id="caixa-motivo"
                maxLength={200}
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                aria-invalid={erros.motivo ? true : undefined}
              />
              <button
                type="button"
                className="botao botao-secundario"
                disabled={!motivo.trim() || liberar.isPending}
                onClick={() => liberar.mutate(motivo)}
              >
                {liberar.isPending ? "Liberando…" : "Liberar caixa"}
              </button>
            </div>
            {erros.motivo && <span className="erro-campo">{erros.motivo}</span>}
          </div>
        </div>
      )}

      <div className="campo">
        <label htmlFor="caixa-observacoes">
          Observações <span className="opcional">(opcional)</span>
        </label>
        <input
          id="caixa-observacoes"
          maxLength={200}
          value={observacoes}
          disabled={!podeEditar}
          placeholder="Ex.: caixa grande, alça quebrada"
          onChange={(e) => setObservacoes(e.target.value)}
        />
      </div>
      <label className="campo-check">
        <input
          type="checkbox"
          checked={ativo}
          disabled={!podeEditar}
          onChange={(e) => setAtivo(e.target.checked)}
        />
        Caixa ativa <span className="opcional">(desative a caixa perdida ou danificada)</span>
      </label>
      {erros.ativo && <span className="erro-campo">{erros.ativo}</span>}

      <div className="historico-caixa">
        <h3>Histórico de uso</h3>
        {caixa.usos.length === 0 ? (
          <p className="vazio">Esta caixa ainda não foi usada.</p>
        ) : (
          <ul>
            {caixa.usos.map((u) => (
              <li key={u.id}>
                <strong>{u.referencia ?? "Sem referência"}</strong>
                <span>
                  {dataHora(u.aberto_em)}
                  {u.aberto_por && ` · ${u.aberto_por}`}
                  {" → "}
                  {u.fechado_em ? `${dataHora(u.fechado_em)} · ${u.fechamento_rotulo}` : "em uso"}
                  {u.fechado_por && ` por ${u.fechado_por}`}
                </span>
                {u.motivo && <small>Motivo: {u.motivo}</small>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </JanelaFormulario>
  );
}
