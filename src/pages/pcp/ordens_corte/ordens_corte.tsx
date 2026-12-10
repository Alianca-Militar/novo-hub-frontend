import { mensagemDeErro } from "@/shared";
import { Plus } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { useNavigate } from "react-router";

import { usePermissao } from "@/auth/use_permissao";
import { Busca } from "@/components/busca/busca";
import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";
import { Paginacao } from "@/components/paginacao/paginacao";

import {
  CLASSE_STATUS_OC,
  dataHora,
  POR_PAGINA,
  STATUS_OC,
  useCriarOc,
  useGrade,
  useOcs,
  useReferenciasOc,
  type FiltrosOcs,
  type LinhaGrade,
} from "./ordens_corte_api";

import "./ordens_corte.css";

/** PCP → Ordens de corte: o PCP cria a OC; o corte bipa o código dela (no risco) para iniciar. */
export function OrdensCorte() {
  const pode = usePermissao("pcp");
  const [filtros, setFiltros] = useState<FiltrosOcs>({ busca: "", status: "", pagina: 1 });
  const buscaAdiada = useDeferredValue(filtros.busca);
  const { data: pagina, isPending, isFetching, error } = useOcs({ ...filtros, busca: buscaAdiada });
  const [criando, setCriando] = useState(false);
  const navegar = useNavigate();
  const abrir = (id: number) => navegar(`/pcp/ocs/${id}`);

  function filtrar(mudanca: Partial<FiltrosOcs>) {
    setFiltros((atual) => ({ ...atual, ...mudanca, pagina: 1 }));
  }

  return (
    <div className="pagina-ordens-corte">
      <div className="topo">
        <p>
          Cada OC é de uma referência, com a quantidade de cada cor e tamanho. O código da OC vai no risco: o
          corte bipa esse código no coletor para iniciar o corte.
        </p>
        {pode("criar") && (
          <button className="botao botao-primario" onClick={() => setCriando(true)}>
            <Plus size={16} />
            Nova OC
          </button>
        )}
      </div>

      <div className="filtros">
        <Busca
          valor={filtros.busca}
          aoMudar={(busca) => filtrar({ busca })}
          placeholder="Buscar por OC ou referência"
        />
        <select
          aria-label="Status"
          value={filtros.status}
          onChange={(e) => filtrar({ status: e.target.value as FiltrosOcs["status"] })}
        >
          <option value="">Todos os status</option>
          {STATUS_OC.map((s) => (
            <option key={s.valor} value={s.valor}>
              {s.rotulo}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível carregar as ordens de corte.")}
        </div>
      )}

      <div className={`cartao tabela-rolagem${isFetching ? " atualizando" : ""}`}>
        <table className="tabela">
          <thead>
            <tr>
              <th>OC</th>
              <th>Referência</th>
              <th className="numero">Peças</th>
              <th>Status</th>
              <th>Criada em</th>
              <th>Criada por</th>
              <th>Corte iniciado</th>
            </tr>
          </thead>
          <tbody>
            {isPending && (
              <tr>
                <td className="vazio" colSpan={7}>
                  Carregando…
                </td>
              </tr>
            )}
            {pagina?.results.length === 0 && (
              <tr>
                <td className="vazio" colSpan={7}>
                  {filtros.busca || filtros.status
                    ? "Nenhuma OC com esses filtros."
                    : "Nenhuma OC criada ainda."}
                </td>
              </tr>
            )}
            {pagina?.results.map((oc) => (
              <tr key={oc.id} onClick={() => abrir(oc.id)}>
                <td className="codigo">{oc.codigo}</td>
                <td>
                  {oc.referencia_codigo} · {oc.referencia_descricao}
                </td>
                <td className="numero">{oc.pecas}</td>
                <td>
                  <span className={`etiqueta ${CLASSE_STATUS_OC[oc.status]}`}>{oc.status_rotulo}</span>
                </td>
                <td>{dataHora(oc.criada_em)}</td>
                <td>{oc.criada_por ?? "—"}</td>
                <td>{dataHora(oc.iniciada_em)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagina && (
        <Paginacao
          pagina={filtros.pagina}
          total={pagina.count}
          porPagina={POR_PAGINA}
          rotulo="OCs"
          aoMudar={(p) => setFiltros((atual) => ({ ...atual, pagina: p }))}
        />
      )}

      {criando && (
        <JanelaNovaOc
          aoFechar={() => setCriando(false)}
          aoCriar={(id) => {
            setCriando(false);
            abrir(id);
          }}
        />
      )}
    </div>
  );
}

/** Grade cor × tamanho a partir dos SKUs da referência. */
function montarGrade(linhas: LinhaGrade[]) {
  const cores = [...new Set(linhas.map((l) => l.cor))];
  const tamanhos = [...new Set(linhas.map((l) => l.tamanho))]; // já vêm na ordem da grade
  const celula = new Map(linhas.map((l) => [`${l.cor}|${l.tamanho}`, l]));
  return { cores, tamanhos, celula };
}

function JanelaNovaOc({ aoFechar, aoCriar }: { aoFechar: () => void; aoCriar: (id: number) => void }) {
  const [busca, setBusca] = useState("");
  const buscaAdiada = useDeferredValue(busca);
  const { data: referencias, isPending, isFetching } = useReferenciasOc(buscaAdiada);
  const [referencia, setReferencia] = useState<number | null>(null);
  const { data: linhas, isPending: carregandoGrade } = useGrade(referencia);
  const [quantidades, setQuantidades] = useState<Record<number, string>>({});
  const [observacoes, setObservacoes] = useState("");
  const criar = useCriarOc();
  const [aviso, setAviso] = useState<string | null>(null);

  const grade = useMemo(() => montarGrade(linhas ?? []), [linhas]);
  const total = Object.values(quantidades).reduce((soma, v) => soma + (Number(v) || 0), 0);
  const erro = criar.error ? mensagemDeErro(criar.error) : aviso;

  function salvar() {
    if (referencia === null) return setAviso("Escolha a referência.");
    if (total === 0) return setAviso("Informe a quantidade de pelo menos um tamanho.");
    const itens = Object.fromEntries(
      Object.entries(quantidades)
        .map(([pk, v]) => [Number(pk), Number(v) || 0])
        .filter(([, qtd]) => qtd > 0),
    );
    criar.mutate({ referencia, itens, observacoes }, { onSuccess: (oc) => aoCriar(oc.id) });
  }

  return (
    <JanelaFormulario
      aberta
      titulo="Nova ordem de corte"
      textoSalvar={total ? `Criar OC (${total} peças)` : "Criar OC"}
      processando={criar.isPending}
      erro={erro}
      aoFechar={aoFechar}
      aoSalvar={salvar}
    >
      {referencia === null ? (
        <>
          <p className="ajuda-janela">
            Escolha a referência. Só aparecem as que têm SKUs vinculados na grade.
          </p>
          <Busca valor={busca} aoMudar={setBusca} placeholder="Buscar por código ou nome" />
          <div className={`lista-ref-oc${isFetching ? " atualizando" : ""}`}>
            {isPending && <p className="vazio">Carregando…</p>}
            {referencias?.length === 0 && <p className="vazio">Nenhuma referência encontrada.</p>}
            {referencias?.map((r) => (
              <button
                type="button"
                key={r.id}
                onClick={() => {
                  setReferencia(r.id);
                  setAviso(null);
                }}
              >
                <strong>{r.codigo}</strong>
                <span>{r.descricao}</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="referencia-escolhida">
            <strong>{referencias?.find((r) => r.id === referencia)?.codigo}</strong>
            <span>{referencias?.find((r) => r.id === referencia)?.descricao}</span>
            <button
              type="button"
              className="botao-link"
              onClick={() => {
                setReferencia(null);
                setQuantidades({});
              }}
            >
              Trocar
            </button>
          </div>
          {carregandoGrade ? (
            <p className="vazio">Carregando a grade…</p>
          ) : (
            <div className="grade-rolagem">
              <table className="grade-oc">
                <thead>
                  <tr>
                    <th>Cor</th>
                    {grade.tamanhos.map((t) => (
                      <th key={t}>{t || "—"}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {grade.cores.map((cor) => (
                    <tr key={cor}>
                      <th>{cor || "—"}</th>
                      {grade.tamanhos.map((tam) => {
                        const sku = grade.celula.get(`${cor}|${tam}`);
                        return (
                          <td key={tam}>
                            {sku && (
                              <input
                                inputMode="numeric"
                                aria-label={`${cor} ${tam}`}
                                title={sku.codigo}
                                value={quantidades[sku.produto] ?? ""}
                                onChange={(e) =>
                                  setQuantidades((atual) => ({
                                    ...atual,
                                    [sku.produto]: e.target.value.replace(/\D/g, ""),
                                  }))
                                }
                              />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="campo">
            <label htmlFor="oc-observacoes">
              Observações <span className="opcional">(opcional)</span>
            </label>
            <input
              id="oc-observacoes"
              maxLength={300}
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
            />
          </div>
        </>
      )}
    </JanelaFormulario>
  );
}
