import { ErroApi, errosDosCampos, mensagemDeErro } from "@/shared";
import { Link2, RefreshCw, Trash2, Undo2, X } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Link, useNavigate } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { Busca } from "@/components/busca/busca";
import { formatarDataHora } from "@/components/datepicker/datas";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";
import { Paginacao } from "@/components/paginacao/paginacao";

import { useProximoCodigo, useReferencias } from "../referencias/referencias_api";
import {
  POR_PAGINA,
  useDescartar,
  useGruposSap,
  useProdutos,
  useRestaurar,
  useSincronizar,
  useSituacaoSap,
  useVincular,
  type AbaProdutos,
  type FiltrosProdutos,
  type Posicao,
  type Produto,
} from "./produtos_api";

import "./produtos.css";

const ABAS: { valor: AbaProdutos; rotulo: string }[] = [
  { valor: "pendentes", rotulo: "Aguardando vínculo" },
  { valor: "vinculados", rotulo: "Vinculados" },
  { valor: "descartados", rotulo: "Descartados" },
];

const VAZIO: Record<AbaProdutos, { filtrado: string; geral: string }> = {
  pendentes: {
    filtrado: "Nenhum produto aguardando vínculo com esses filtros.",
    geral: "Todos os produtos já estão em uma referência ou foram descartados.",
  },
  vinculados: {
    filtrado: "Nenhum produto vinculado com esses filtros.",
    geral: "Nenhum produto vinculado ainda.",
  },
  descartados: {
    filtrado: "Nenhum produto descartado com esses filtros.",
    geral: "Nenhum produto descartado.",
  },
};

/**
 * Cadastros → Produtos do SAP, em 3 abas: aguardando vínculo (salvar em uma referência ou descartar),
 * vinculados (em qual referência estão) e descartados (dá para voltar para aguardando).
 */
export function Produtos() {
  const pode = usePermissao("cadastros");
  const [aba, setAba] = useState<AbaProdutos>("pendentes");
  const [busca, setBusca] = useState("");
  const [grupo, setGrupo] = useState("");
  const [status, setStatus] = useState<FiltrosProdutos["status"]>("");
  const [pagina, setPagina] = useState(1);
  const buscaAdiada = useDeferredValue(busca);
  // A seleção vale entre páginas e filtros (da mesma aba): dá para juntar SKUs de buscas diferentes.
  const [selecionados, setSelecionados] = useState<Map<number, Produto>>(new Map());
  const [vinculando, setVinculando] = useState(false);
  const [descartando, setDescartando] = useState(false);
  const restaurar = useRestaurar();

  const { data, isPending, isFetching, error } = useProdutos(aba, {
    busca: buscaAdiada,
    grupo_sap: grupo,
    status,
    pagina,
  });
  const { data: todosGrupos } = useGruposSap();
  const grupos = todosGrupos?.filter((g) => g.tipo === "produto");
  const produtos = data?.results ?? [];
  const marcavel = pode("editar") && aba !== "vinculados";
  const todosDaPaginaMarcados = produtos.length > 0 && produtos.every((p) => selecionados.has(p.id));
  const colunas = 5 + (marcavel ? 1 : 0) + (aba === "pendentes" ? 0 : 1);

  function filtrar<T>(definir: (valor: T) => void) {
    return (valor: T) => {
      definir(valor);
      setPagina(1);
    };
  }

  function trocarAba(nova: AbaProdutos) {
    setAba(nova);
    setPagina(1);
    setSelecionados(new Map());
    restaurar.reset();
  }

  function alternar(produto: Produto) {
    setSelecionados((atual) => {
      const novo = new Map(atual);
      if (novo.has(produto.id)) novo.delete(produto.id);
      else novo.set(produto.id, produto);
      return novo;
    });
  }

  function alternarPagina() {
    setSelecionados((atual) => {
      const novo = new Map(atual);
      for (const p of produtos) {
        if (todosDaPaginaMarcados) novo.delete(p.id);
        else novo.set(p.id, p);
      }
      return novo;
    });
  }

  return (
    <div className="pagina-produtos">
      <SituacaoSap podeSincronizar={pode("editar")} />

      <nav className="abas-produtos" aria-label="Situação dos produtos">
        {ABAS.map((a) => (
          <button
            key={a.valor}
            type="button"
            className={a.valor === aba ? "ativa" : ""}
            aria-pressed={a.valor === aba}
            onClick={() => trocarAba(a.valor)}
          >
            {a.rotulo}
            {a.valor === aba && data && <span className="contagem">{data.count}</span>}
          </button>
        ))}
      </nav>

      <div className="filtros">
        <Busca valor={busca} aoMudar={filtrar(setBusca)} placeholder="Buscar por código, descrição ou EAN" />
        <select aria-label="Grupo no SAP" value={grupo} onChange={(e) => filtrar(setGrupo)(e.target.value)}>
          <option value="">Todos os grupos</option>
          {grupos?.map((g) => (
            <option key={g.codigo} value={g.codigo}>
              {g.nome || `Grupo ${g.codigo}`}
              {aba === "pendentes" ? ` (${g.pendentes})` : ""}
            </option>
          ))}
        </select>
        <select
          aria-label="Situação no SAP"
          value={status}
          onChange={(e) => filtrar(setStatus)(e.target.value as FiltrosProdutos["status"])}
        >
          <option value="ativos">Ativos no SAP</option>
          <option value="inativos">Inativos no SAP</option>
          <option value="">Todos</option>
        </select>
      </div>

      {(error || restaurar.error) && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error ?? restaurar.error, "Não foi possível carregar os produtos.")}
        </div>
      )}

      <div className={`cartao tabela-rolagem${isFetching ? " atualizando" : ""}`}>
        <table className="tabela">
          <thead>
            <tr>
              {marcavel && (
                <th className="marcar">
                  <input
                    type="checkbox"
                    aria-label="Marcar todos desta página"
                    checked={todosDaPaginaMarcados}
                    onChange={alternarPagina}
                  />
                </th>
              )}
              <th>Código SAP</th>
              <th>Descrição</th>
              <th>EAN</th>
              <th>Grupo no SAP</th>
              <th>Un.</th>
              {aba === "vinculados" && <th>Referência</th>}
              {aba === "descartados" && <th>Descartado</th>}
            </tr>
          </thead>
          <tbody>
            {isPending && (
              <tr>
                <td className="vazio" colSpan={colunas}>
                  Carregando…
                </td>
              </tr>
            )}
            {data?.count === 0 && (
              <tr>
                <td className="vazio" colSpan={colunas}>
                  {grupos?.length === 0 ? (
                    <>
                      Nenhum grupo do SAP trazido como produto. Escolha em{" "}
                      <Link to="/cadastros/grupos-sap">Grupos do SAP</Link> de quais grupos o HUB traz os
                      itens.
                    </>
                  ) : buscaAdiada || grupo ? (
                    VAZIO[aba].filtrado
                  ) : (
                    VAZIO[aba].geral
                  )}
                </td>
              </tr>
            )}
            {produtos.map((p) => (
              <tr
                key={p.id}
                className={`${selecionados.has(p.id) ? "marcado" : ""} ${p.ativo ? "" : "inativo"}`}
                onClick={marcavel ? () => alternar(p) : undefined}
              >
                {marcavel && (
                  <td className="marcar">
                    <input
                      type="checkbox"
                      aria-label={`Marcar ${p.codigo}`}
                      checked={selecionados.has(p.id)}
                      onChange={() => alternar(p)}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </td>
                )}
                <td>
                  <code>{p.codigo}</code>
                </td>
                <td>
                  {p.descricao}
                  {!p.ativo && <span className="etiqueta neutra">Inativo no SAP</span>}
                </td>
                <td className="ean">{p.ean || "—"}</td>
                <td>{p.grupo_sap || "—"}</td>
                <td>{p.unidade}</td>
                {aba === "vinculados" && (
                  <td>
                    {p.referencia ? (
                      <Link to={`/cadastros/referencias/${p.referencia}`}>{p.referencia_codigo}</Link>
                    ) : (
                      "—"
                    )}
                  </td>
                )}
                {aba === "descartados" && (
                  <td className="descarte">
                    {formatarDataHora(p.descartado_em)}
                    {p.descartado_por && <small>por {p.descartado_por}</small>}
                    {p.motivo_descarte && <small className="motivo">{p.motivo_descarte}</small>}
                  </td>
                )}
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
        rotulo={ABAS.find((a) => a.valor === aba)?.rotulo.toLowerCase() ?? "produtos"}
      />

      {selecionados.size > 0 && (
        <div className="barra-selecao cartao" role="region" aria-label="Produtos selecionados">
          <span>
            <strong>{selecionados.size}</strong>{" "}
            {selecionados.size === 1 ? "SKU selecionado" : "SKUs selecionados"}
          </span>
          <button type="button" className="botao-link" onClick={() => setSelecionados(new Map())}>
            <X size={14} />
            Limpar
          </button>
          {aba === "pendentes" ? (
            <>
              <button type="button" className="botao botao-secundario" onClick={() => setDescartando(true)}>
                <Trash2 size={16} />
                Descartar
              </button>
              <button type="button" className="botao botao-primario" onClick={() => setVinculando(true)}>
                <Link2 size={16} />
                Salvar em uma referência
              </button>
            </>
          ) : (
            <button
              type="button"
              className="botao botao-primario"
              disabled={restaurar.isPending}
              onClick={() =>
                restaurar.mutate([...selecionados.keys()], { onSuccess: () => setSelecionados(new Map()) })
              }
            >
              <Undo2 size={16} />
              Voltar para aguardando vínculo
            </button>
          )}
        </div>
      )}

      {vinculando && (
        <JanelaVincular
          produtos={[...selecionados.values()]}
          podeCriar={pode("criar")}
          aoFechar={() => setVinculando(false)}
          aoVincular={() => setSelecionados(new Map())}
        />
      )}

      {descartando && (
        <JanelaDescartar
          produtos={[...selecionados.values()]}
          aoFechar={() => setDescartando(false)}
          aoDescartar={() => {
            setDescartando(false);
            setSelecionados(new Map());
          }}
        />
      )}
    </div>
  );
}

/** Confirma o descarte dos SKUs marcados, com um motivo opcional (ex.: "duplicado do PRP002"). */
function JanelaDescartar({
  produtos,
  aoFechar,
  aoDescartar,
}: {
  produtos: Produto[];
  aoFechar: () => void;
  aoDescartar: () => void;
}) {
  const descartar = useDescartar();
  const [motivo, setMotivo] = useState("");
  const qtd = produtos.length;

  return (
    <JanelaFormulario
      aberta
      titulo={qtd === 1 ? "Descartar 1 SKU" : `Descartar ${qtd} SKUs`}
      textoSalvar="Descartar"
      processando={descartar.isPending}
      erro={descartar.error ? mensagemDeErro(descartar.error) : null}
      aoFechar={aoFechar}
      aoSalvar={() =>
        descartar.mutate({ produtos: produtos.map((p) => p.id), motivo }, { onSuccess: aoDescartar })
      }
    >
      <p className="ajuda-janela">
        {qtd === 1 ? "O SKU sai" : "Os SKUs saem"} da lista de aguardando vínculo e{" "}
        {qtd === 1 ? "vai" : "vão"} para a aba Descartados. Dá para voltar quando quiser.
      </p>
      <ul className="lista-descartar">
        {produtos.slice(0, 8).map((p) => (
          <li key={p.id}>
            <code>{p.codigo}</code> {p.descricao}
          </li>
        ))}
        {qtd > 8 && <li>… e mais {qtd - 8}</li>}
      </ul>
      <div className="campo">
        <label htmlFor="descarte-motivo">
          Motivo <span className="opcional">(opcional)</span>
        </label>
        <input
          id="descarte-motivo"
          maxLength={200}
          value={motivo}
          placeholder="Ex.: duplicado do PRP002, não é mais produzido"
          onChange={(e) => setMotivo(e.target.value)}
        />
      </div>
    </JanelaFormulario>
  );
}

/** Faixa com a situação da integração com o SAP e o botão "Sincronizar agora". */
export function SituacaoSap({ podeSincronizar }: { podeSincronizar: boolean }) {
  const { data: situacao } = useSituacaoSap();
  const sincronizar = useSincronizar();
  if (!situacao) return null;

  const ultima = situacao.ultima;
  let texto: string;
  if (!situacao.configurado) texto = "Integração com o SAP ainda não configurada.";
  else if (situacao.em_andamento) texto = "Sincronizando com o SAP…";
  else if (!ultima) texto = "Ainda não sincronizou com o SAP.";
  else if (ultima.situacao === "erro") texto = `A última sincronização falhou: ${ultima.erro}`;
  else
    texto =
      `Sincronizado com o SAP ${formatarDataHora(ultima.fim)} · ${ultima.novos} novos, ` +
      `${ultima.alterados} alterados. Atualiza sozinho a cada 15 minutos.`;

  return (
    <div className={`situacao-sap ${ultima?.situacao === "erro" && !situacao.em_andamento ? "erro" : ""}`}>
      <p>
        {texto}
        {ultima?.situacao === "erro" && situacao.ultima_ok_em && (
          <small>Última que deu certo: {formatarDataHora(situacao.ultima_ok_em)}.</small>
        )}
      </p>
      {podeSincronizar && situacao.configurado && (
        <button
          type="button"
          className="botao botao-secundario botao-pequeno"
          disabled={situacao.em_andamento || sincronizar.isPending}
          onClick={() => sincronizar.mutate()}
        >
          <RefreshCw size={14} className={situacao.em_andamento ? "girando" : ""} />
          Sincronizar agora
        </button>
      )}
      {sincronizar.error && <span className="erro-campo">{mensagemDeErro(sincronizar.error)}</span>}
    </div>
  );
}

/** Descrição comum aos SKUs, sem o tamanho: "SAPATO 727 TAM 42" + "SAPATO 727 TAM 43" → "SAPATO 727". */
function descricaoComum(produtos: Produto[]): string {
  const descricoes = produtos.map((p) => p.descricao.trim());
  let prefixo = descricoes[0] ?? "";
  for (const d of descricoes) {
    while (!d.startsWith(prefixo)) prefixo = prefixo.slice(0, -1);
  }
  // Parou no meio de uma palavra ("... TAM 4"): volta até o último espaço.
  if (descricoes.some((d) => d.length > prefixo.length && d[prefixo.length] !== " ")) {
    prefixo = prefixo.slice(0, prefixo.lastIndexOf(" ") + 1);
  }
  return prefixo.replace(/\s+TAM(ANHO)?\.?(\s.*)?$/i, "").trim();
}

/** Erros da referência nova vêm aninhados: {"nova": {"descricao": ["..."]}} (ou em "subproduto"). */
function errosDaNova(erro: unknown): Record<string, string> {
  if (!(erro instanceof ErroApi) || erro.status !== 400) return {};
  const dados = erro.dados as {
    nova?: Record<string, string[]>;
    subproduto?: Record<string, string[]>;
  } | null;
  const nova = dados?.nova ?? dados?.subproduto;
  if (!nova || typeof nova !== "object") return {};
  return Object.fromEntries(Object.entries(nova).map(([campo, msgs]) => [campo, [msgs].flat().join(" ")]));
}

interface PropsJanelaVincular {
  produtos: Produto[];
  podeCriar: boolean;
  aoFechar: () => void;
  aoVincular: () => void;
}

function JanelaVincular({ produtos, podeCriar, aoFechar, aoVincular }: PropsJanelaVincular) {
  const navegar = useNavigate();
  const [modo, setModo] = useState<"existente" | "nova" | "subproduto">("existente");
  const [posicao, setPosicao] = useState<Posicao>("cima");
  const [busca, setBusca] = useState("");
  const [escolhida, setEscolhida] = useState<number | null>(null);
  const sugestao = descricaoComum(produtos);
  const [descricaoNova, setDescricaoNova] = useState(sugestao);
  // Só para mostrar: o backend grava o próximo da sequência na hora de criar.
  const { data: proximo } = useProximoCodigo();
  const buscaAdiada = useDeferredValue(busca);
  const { data: referencias, isFetching } = useReferencias({
    busca: buscaAdiada,
    status: "ativos",
    pendentes: false,
    pagina: 1,
  });
  const vincular = useVincular();

  const errosNova = errosDaNova(vincular.error);
  const erroProdutos = errosDosCampos(vincular.error).produtos;
  const [semEscolha, setSemEscolha] = useState(false);
  const erroGeral =
    erroProdutos ??
    (vincular.error && Object.keys(errosNova).length === 0 ? mensagemDeErro(vincular.error) : null) ??
    (semEscolha && modo !== "nova" && escolhida === null
      ? modo === "subproduto"
        ? "Escolha a referência do conjunto na lista."
        : "Escolha a referência na lista."
      : null);
  // Subproduto de subproduto não existe: na escolha da mãe só aparecem referências que não são subprodutos.
  const lista = (referencias?.results ?? []).filter((r) => modo !== "subproduto" || r.mae === null);
  const mae = lista.find((r) => r.id === escolhida);

  function trocarModo(novo: typeof modo) {
    setModo(novo);
    setEscolhida(null);
    setSemEscolha(false);
  }

  function salvar() {
    if (modo !== "nova" && escolhida === null) {
      setSemEscolha(true);
      return;
    }
    const destino =
      modo === "existente"
        ? { referencia: escolhida as number }
        : modo === "subproduto"
          ? { subproduto: { mae: escolhida as number, posicao, descricao: descricaoNova } }
          : { nova: { descricao: descricaoNova } };
    vincular.mutate(
      { produtos: produtos.map((p) => p.id), destino },
      {
        onSuccess: ({ referencia }) => {
          aoVincular();
          navegar(`/cadastros/referencias/${referencia}`);
        },
      },
    );
  }

  return (
    <JanelaFormulario
      aberta
      titulo={`Salvar ${produtos.length} ${produtos.length === 1 ? "SKU" : "SKUs"} em uma referência`}
      textoSalvar={
        modo === "nova"
          ? "Criar referência"
          : modo === "subproduto"
            ? "Gerar subproduto"
            : "Salvar na referência"
      }
      processando={vincular.isPending}
      erro={erroGeral}
      aoSalvar={salvar}
      aoFechar={aoFechar}
    >
      <ul className="vincular-skus">
        {produtos.slice(0, 6).map((p) => (
          <li key={p.id}>
            <code>{p.codigo}</code> {p.descricao}
          </li>
        ))}
        {produtos.length > 6 && <li className="mais">e mais {produtos.length - 6}</li>}
      </ul>

      <div className="vincular-modo" role="radiogroup" aria-label="Referência">
        <label className={modo === "existente" ? "ativo" : ""}>
          <input type="radio" checked={modo === "existente"} onChange={() => trocarModo("existente")} />
          Referência que já existe
        </label>
        <label
          className={modo === "nova" ? "ativo" : ""}
          title={podeCriar ? undefined : "Sem permissão para criar"}
        >
          <input
            type="radio"
            checked={modo === "nova"}
            disabled={!podeCriar}
            onChange={() => trocarModo("nova")}
          />
          Nova referência
        </label>
        <label
          className={modo === "subproduto" ? "ativo" : ""}
          title={podeCriar ? undefined : "Sem permissão para criar"}
        >
          <input
            type="radio"
            checked={modo === "subproduto"}
            disabled={!podeCriar}
            onChange={() => trocarModo("subproduto")}
          />
          Subproduto de um conjunto
        </label>
      </div>

      {modo !== "nova" ? (
        <div className="vincular-existente">
          <Busca
            valor={busca}
            aoMudar={setBusca}
            placeholder={
              modo === "subproduto"
                ? "Buscar a referência do conjunto (ex.: 50000)"
                : "Buscar referência por código ou descrição"
            }
          />
          <ul className={`lista-referencias${isFetching ? " atualizando" : ""}`}>
            {lista.slice(0, 8).map((r) => (
              <li key={r.id}>
                <label className={escolhida === r.id ? "escolhida" : ""}>
                  <input
                    type="radio"
                    name="referencia"
                    checked={escolhida === r.id}
                    onChange={() => setEscolhida(r.id)}
                  />
                  <strong>{r.codigo}</strong>
                  <span>{r.descricao}</span>
                  <small>
                    {r.total_skus} SKUs · {r.cores} {r.cores === 1 ? "cor" : "cores"}
                  </small>
                </label>
              </li>
            ))}
            {referencias?.count === 0 && (
              <li className="vazio">
                {buscaAdiada ? "Nenhuma referência encontrada." : "Ainda não existe nenhuma referência."}
              </li>
            )}
          </ul>
          {modo === "existente" ? (
            <span className="ajuda">Ex.: SKUs de uma cor nova de um modelo que já está cadastrado.</span>
          ) : (
            <>
              <div className="vincular-modo" role="radiogroup" aria-label="Posição no conjunto">
                <label className={posicao === "cima" ? "ativo" : ""}>
                  <input type="radio" checked={posicao === "cima"} onChange={() => setPosicao("cima")} />
                  Parte de cima (ex.: casaco)
                </label>
                <label className={posicao === "baixo" ? "ativo" : ""}>
                  <input type="radio" checked={posicao === "baixo"} onChange={() => setPosicao("baixo")} />
                  Parte de baixo (ex.: calça)
                </label>
              </div>
              <div className="campo">
                <label htmlFor="sub-descricao">Descrição do subproduto</label>
                <input
                  id="sub-descricao"
                  maxLength={150}
                  value={descricaoNova}
                  onChange={(e) => setDescricaoNova(e.target.value)}
                  aria-invalid={errosNova.descricao ? true : undefined}
                />
                <span className="ajuda">
                  {mae
                    ? `Código: ${mae.codigo}${String.fromCharCode(65 + mae.subprodutos)} (o do conjunto + a próxima letra).`
                    : "Código: o do conjunto + a próxima letra (A, B…)."}{" "}
                  Os SKUs do conjunto (tamanho "G/44") são ligados sozinhos aos de cima (G) e de baixo (44).
                </span>
              </div>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="campo">
            <span className="rotulo">Código da referência</span>
            <span className="codigo-proximo">{proximo?.codigo ?? "…"}</span>
            <span className="ajuda">Próximo da sequência. Não muda depois de criado.</span>
          </div>
          <div className="campo">
            <label htmlFor="ref-descricao">Descrição</label>
            <input
              id="ref-descricao"
              maxLength={150}
              value={descricaoNova}
              onChange={(e) => setDescricaoNova(e.target.value)}
              aria-invalid={errosNova.descricao ? true : undefined}
            />
            {errosNova.descricao && <span className="erro-campo">{errosNova.descricao}</span>}
            <span className="ajuda">
              Categoria, corporação, cor, tamanho e custo você completa na próxima tela.
            </span>
          </div>
        </>
      )}
    </JanelaFormulario>
  );
}
