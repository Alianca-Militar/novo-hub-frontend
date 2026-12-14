import { mensagemDeErro } from "@/shared";
import { ArrowLeft, Check, ChevronDown, ChevronUp, Plus, X } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";

import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import {
  DESTINOS,
  useGerarOp,
  useGerarOpsConjunto,
  useItensDisponiveis,
  type DestinoOp,
  type ItemDisponivel,
  type OcDisponivel,
} from "../ordens_producao/ordens_producao_api";

import "./nova_op.css";

/** Item escolhido para a OP, com a OC de onde veio. */
interface ItemDaOp extends ItemDisponivel {
  oc: string;
}

const rotulo = (item: ItemDisponivel) => [item.cor, item.tamanho].filter(Boolean).join(" ");

/**
 * PCP → Nova OP: lista as OCs conferidas com os itens disponíveis. "+ Adicionar" põe o item (tamanho) na
 * OP em montagem; "Gerar OP" na barra abre a janela (destino, observações). Só junta itens da mesma referência.
 */
export function NovaOp() {
  const navegar = useNavigate();
  const { data: ocs, isPending, error } = useItensDisponiveis();
  const gerar = useGerarOp();
  const [itens, setItens] = useState<ItemDaOp[]>([]);
  const [fechadas, setFechadas] = useState<Set<number>>(new Set());
  const [janelaAberta, setJanelaAberta] = useState(false);
  const [destino, setDestino] = useState<DestinoOp>("interno");
  const [observacoes, setObservacoes] = useState("");

  const referenciaDaOp = itens[0]?.referencia ?? null;
  const total = itens.reduce((soma, i) => soma + i.cortada, 0);

  function adicionar(oc: OcDisponivel, item: ItemDisponivel) {
    // Não abre a janela: dá para ir adicionando os outros tamanhos da mesma referência.
    setItens((atual) => [...atual, { ...item, oc: oc.codigo }]);
    gerar.reset();
  }

  function remover(id: number) {
    setItens((atual) => atual.filter((i) => i.id !== id));
    gerar.reset();
  }

  function alternar(oc: number) {
    setFechadas((atual) => {
      const nova = new Set(atual);
      if (nova.has(oc)) nova.delete(oc);
      else nova.add(oc);
      return nova;
    });
  }

  function gerarOp() {
    if (itens.length === 0) return;
    gerar.mutate(
      { itens: itens.map((i) => i.id), destino, observacoes },
      { onSuccess: () => navegar("/pcp/ops") },
    );
  }

  return (
    <div className="pagina-nova-op">
      <Link to="/pcp/ops" className="botao-link voltar">
        <ArrowLeft size={16} />
        Voltar
      </Link>
      <h1>Nova ordem de produção</h1>

      {isPending && <p className="carregando-tela">Carregando…</p>}
      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar as OCs conferidas.")}
        </div>
      )}
      {ocs?.length === 0 && (
        <div className="cartao vazio">
          Nenhuma OC com item conferido disponível. Lance os pacotes e confira uma OC em Ordens de corte.
        </div>
      )}
      {ocs && ocs.length > 0 && (
        <p className="ajuda">
          Clique em <strong>+ Adicionar</strong> em cada tamanho que vai na OP (todos da mesma referência,
          mesmo de OCs diferentes) e depois em <strong>Gerar OP</strong>, na barra embaixo.
        </p>
      )}

      <div className="ocs">
        {ocs?.map((oc) => {
          if (oc.conjunto) return <OcDeConjunto key={oc.id} oc={oc} />;
          const aberta = !fechadas.has(oc.id);
          // OC sem nenhum item da referência da OP em montagem fica apagada.
          const outraReferencia =
            referenciaDaOp !== null && !oc.itens.some((i) => i.referencia === referenciaDaOp);
          const varias = new Set(oc.itens.map((i) => i.referencia)).size > 1;
          return (
            <section key={oc.id} className={`cartao oc${outraReferencia ? " outra-referencia" : ""}`}>
              <button
                type="button"
                className="cabecalho-oc"
                onClick={() => alternar(oc.id)}
                aria-expanded={aberta}
              >
                <strong>{oc.codigo}</strong>
                <span>
                  {oc.referencia_codigo} · {oc.referencia_descricao}
                </span>
                <small>
                  {new Date(oc.conferida_em).toLocaleDateString("pt-BR")} · {oc.itens.length} item(ns)
                </small>
                {aberta ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </button>
              {aberta && (
                <ul>
                  {oc.itens.map((item) => {
                    const naOp = itens.some((i) => i.id === item.id);
                    const bloqueado = referenciaDaOp !== null && item.referencia !== referenciaDaOp;
                    return (
                      <li key={item.id}>
                        <div>
                          <strong>{item.codigo}</strong>
                          {varias && <small>{item.referencia_codigo}</small>}
                          <span>{item.descricao}</span>
                          <small>{rotulo(item)}</small>
                        </div>
                        <b className="quantidade">{item.cortada} un</b>
                        {naOp ? (
                          <button
                            type="button"
                            className="na-op"
                            title="Tirar da OP"
                            onClick={() => remover(item.id)}
                          >
                            <Check size={14} />
                            Na OP
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="botao botao-secundario botao-pequeno"
                            disabled={bloqueado}
                            title={bloqueado ? "A OP já tem itens de outra referência" : undefined}
                            onClick={() => adicionar(oc, item)}
                          >
                            <Plus size={14} />
                            Adicionar
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      {itens.length > 0 && !janelaAberta && (
        <div className="barra-op">
          <span>
            OP em montagem: <strong>{itens.length} item(ns)</strong> · {total} peças
          </span>
          <button className="botao botao-primario" onClick={() => setJanelaAberta(true)}>
            Gerar OP
          </button>
        </div>
      )}

      <JanelaFormulario
        aberta={janelaAberta}
        titulo="Nova OP"
        textoSalvar={`Gerar OP (${total} peças)`}
        processando={gerar.isPending}
        erro={
          gerar.error
            ? mensagemDeErro(gerar.error)
            : itens.length === 0
              ? "Adicione pelo menos um item."
              : null
        }
        aoSalvar={gerarOp}
        aoFechar={() => setJanelaAberta(false)}
      >
        <div className="janela-op">
          <ul className="itens-op">
            {itens.map((item) => (
              <li key={item.id}>
                <div>
                  <strong>
                    {item.codigo} · {rotulo(item)}
                  </strong>
                  <small>
                    {item.oc} · {item.descricao}
                  </small>
                </div>
                <b>{item.cortada} un</b>
                <button
                  type="button"
                  className="botao-link perigo"
                  aria-label={`Tirar ${item.codigo} da OP`}
                  onClick={() => remover(item.id)}
                >
                  <X size={14} />
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="botao-link adicionar-mais" onClick={() => setJanelaAberta(false)}>
            <Plus size={14} />
            Adicionar mais itens
          </button>

          <fieldset className="destino">
            <legend>Destino</legend>
            {DESTINOS.map((d) => (
              <label key={d.valor}>
                <input
                  type="radio"
                  name="destino"
                  value={d.valor}
                  checked={destino === d.valor}
                  onChange={() => setDestino(d.valor)}
                />
                {d.rotulo}
              </label>
            ))}
          </fieldset>

          <div className="campo">
            <label htmlFor="op-observacoes">
              Observações <span className="opcional">(opcional)</span>
            </label>
            <input
              id="op-observacoes"
              maxLength={300}
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
            />
          </div>
        </div>
      </JanelaFormulario>
    </div>
  );
}

const PARTES = [
  { posicao: "cima", rotulo: "Parte de cima" },
  { posicao: "baixo", rotulo: "Parte de baixo" },
] as const;

/**
 * OC de conjunto: as duas OPs (parte de cima e de baixo) nascem juntas, ligadas como irmãs. Cada uma tem o
 * seu destino (ex.: casaco interno e calça no outsourcing).
 */
function OcDeConjunto({ oc }: { oc: OcDisponivel }) {
  const navegar = useNavigate();
  const gerar = useGerarOpsConjunto();
  const [aberta, setAberta] = useState(false);
  const [destinos, setDestinos] = useState<{ cima: DestinoOp; baixo: DestinoOp }>({
    cima: "interno",
    baixo: "interno",
  });
  const [observacoes, setObservacoes] = useState("");
  const parte = (posicao: "cima" | "baixo") => oc.itens.filter((i) => i.posicao === posicao);
  const pecas = (posicao: "cima" | "baixo") => parte(posicao).reduce((soma, i) => soma + i.cortada, 0);

  return (
    <section className="cartao oc oc-conjunto">
      <div className="cabecalho-oc">
        <strong>{oc.codigo}</strong>
        <span>
          Conjunto {oc.conjunto?.codigo} · {oc.conjunto?.descricao}
        </span>
        <small>{new Date(oc.conferida_em).toLocaleDateString("pt-BR")}</small>
      </div>
      <ul>
        {PARTES.map(({ posicao, rotulo: nome }) => (
          <li key={posicao}>
            <div>
              <strong>
                {nome} · {parte(posicao)[0]?.referencia_codigo}
              </strong>
              <span>{parte(posicao)[0]?.descricao}</span>
              <small>{parte(posicao).map(rotulo).join(", ")}</small>
            </div>
            <b className="quantidade">{pecas(posicao)} un</b>
          </li>
        ))}
      </ul>
      <div className="acoes-conjunto">
        <button className="botao botao-primario botao-pequeno" onClick={() => setAberta(true)}>
          Gerar as 2 OPs do conjunto
        </button>
      </div>

      <JanelaFormulario
        aberta={aberta}
        titulo={`OPs do conjunto ${oc.conjunto?.codigo ?? ""}`}
        textoSalvar="Gerar as 2 OPs"
        processando={gerar.isPending}
        erro={gerar.error ? mensagemDeErro(gerar.error) : null}
        aoSalvar={() =>
          gerar.mutate({ oc: oc.id, destinos, observacoes }, { onSuccess: () => navegar("/pcp/ops") })
        }
        aoFechar={() => setAberta(false)}
      >
        <div className="janela-op">
          <p className="ajuda">
            Uma OP para cada parte, ligadas como irmãs. Cada uma segue o seu caminho; a embalagem junta as
            duas no conjunto.
          </p>
          {PARTES.map(({ posicao, rotulo: nome }) => (
            <fieldset key={posicao} className="destino">
              <legend>
                {nome} ({parte(posicao)[0]?.referencia_codigo} · {pecas(posicao)} peças)
              </legend>
              {DESTINOS.map((d) => (
                <label key={d.valor}>
                  <input
                    type="radio"
                    name={`destino-${posicao}`}
                    checked={destinos[posicao] === d.valor}
                    onChange={() => setDestinos((atual) => ({ ...atual, [posicao]: d.valor }))}
                  />
                  {d.rotulo}
                </label>
              ))}
            </fieldset>
          ))}
          <div className="campo">
            <label htmlFor={`op-obs-${oc.id}`}>
              Observações <span className="opcional">(opcional, vai nas duas)</span>
            </label>
            <input
              id={`op-obs-${oc.id}`}
              maxLength={300}
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
            />
          </div>
        </div>
      </JanelaFormulario>
    </section>
  );
}
