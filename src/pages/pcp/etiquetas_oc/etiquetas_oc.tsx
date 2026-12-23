import { mensagemDeErro } from "@/shared";
import { ArrowLeft, Check, Printer, Settings } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Link, useParams } from "react-router";

import { CodigoBarras } from "@/components/codigo_barras/codigo_barras";
import { ConfigurarImpressora } from "@/components/zebra/configurar_impressora";
import { imprimirZpl, lerConfig, mensagemZebra, parametrosZpl } from "@/components/zebra/zebra";

import {
  buscarZplOc,
  dataHora,
  useEtiquetasOc,
  useOc,
  type EtiquetaParte,
} from "../ordens_corte/ordens_corte_api";

import "./etiquetas_oc.css";

/**
 * PCP → OC → Etiquetas das partes: uma por SKU × pacote × parte, geradas na conferência. O corte bipa todas
 * para fechar a OC. Na tela, mostra quais já foram bipadas. Imprime na Zebra (ZPL pelo Browser Print), pelo
 * driver do Windows (uma por página) ou em folha A4, conforme a configuração deste computador.
 */
export function EtiquetasOc() {
  const id = Number(useParams().id);
  const { data: oc } = useOc(id);
  const { data: etiquetas, isPending, error } = useEtiquetasOc(id);
  const [config, setConfig] = useState(() => lerConfig("parte"));
  const [configurando, setConfigurando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [mensagem, setMensagem] = useState<{ erro: boolean; texto: string } | null>(null);

  /** Zebra: busca o ZPL (todas ou só `ids`) e manda pelo Browser Print. Outros modos: janela de impressão. */
  async function imprimir(ids?: number[]) {
    if (config.modo !== "zebra") {
      window.print();
      return;
    }
    setMensagem(null);
    setEnviando(true);
    try {
      const extra: Record<string, string> = ids ? { ids: ids.join(",") } : {};
      const { zpl, quantidade } = await buscarZplOc(id, parametrosZpl(config, extra));
      await imprimirZpl(config.dispositivo, zpl);
      setMensagem({
        erro: false,
        texto: `${quantidade} etiqueta(s) enviada(s) para ${config.dispositivo?.name}.`,
      });
    } catch (e) {
      setMensagem({ erro: true, texto: mensagemZebra(e, "Não foi possível imprimir.") });
    } finally {
      setEnviando(false);
    }
  }

  if (isPending) return <p className="carregando-tela">Carregando…</p>;
  if (error || !etiquetas) {
    return (
      <div className="alerta-erro" role="alert">
        {mensagemDeErro(error, "Não foi possível carregar as etiquetas.")}{" "}
        <Link to={`/pcp/ocs/${id}`}>Voltar</Link>
      </div>
    );
  }

  const codigoOc = oc?.codigo ?? "";
  const bipadas = etiquetas.filter((e) => e.bipada_em).length;
  // Agrupa por SKU + pacote, na ordem em que foram geradas.
  const grupos = new Map<string, EtiquetaParte[]>();
  for (const e of etiquetas) {
    const chave = `${e.produto}|${e.pacote}`;
    grupos.set(chave, [...(grupos.get(chave) ?? []), e]);
  }

  return (
    <div className="pagina-etiquetas-oc">
      <div className="barra-impressao">
        <Link to={`/pcp/ocs/${id}`} className="botao-link voltar">
          <ArrowLeft size={16} />
          Voltar
        </Link>
        <span className="contagem">
          {etiquetas.length} etiqueta(s) · {bipadas} bipada(s)
        </span>
        <button className="botao botao-secundario" onClick={() => setConfigurando(true)}>
          <Settings size={16} />
          Configurar impressora
        </button>
        <button
          className="botao botao-primario"
          disabled={!etiquetas.length || enviando}
          onClick={() => imprimir()}
        >
          <Printer size={16} />
          {enviando ? "Enviando…" : `Imprimir${config.modo === "zebra" ? " na Zebra" : ""}`}
        </button>
      </div>
      {mensagem && (
        <div
          className={mensagem.erro ? "alerta-erro" : "alerta-sucesso"}
          role={mensagem.erro ? "alert" : "status"}
        >
          {mensagem.texto}
        </div>
      )}
      {configurando && (
        <ConfigurarImpressora
          aoSalvar={(configs) => {
            if (configs.parte) setConfig(configs.parte);
            setConfigurando(false);
          }}
          aoFechar={() => setConfigurando(false)}
        />
      )}

      <h1>Etiquetas das partes {codigoOc && `— ${codigoOc}`}</h1>

      {etiquetas.length === 0 && (
        <p className="vazio">As etiquetas aparecem aqui depois que os pacotes da OC forem conferidos.</p>
      )}

      {[...grupos.values()].map((grupo) => {
        const e = grupo[0];
        return (
          <section key={`${e.produto}|${e.pacote}`} className="grupo">
            <h2>
              {e.produto} — {e.descricao}
              <span>
                Pacote {e.pacote}/{e.pacotes} · {e.pecas} un
              </span>
            </h2>
            <div className="lista">
              {grupo.map((etiqueta) => (
                <div key={etiqueta.id} className={`previa${etiqueta.bipada_em ? " bipada" : ""}`}>
                  <Etiqueta etiqueta={etiqueta} codigoOc={codigoOc} />
                  {config.modo === "zebra" && (
                    <button
                      className="botao-link reimprimir"
                      disabled={enviando}
                      onClick={() => imprimir([etiqueta.id])}
                    >
                      <Printer size={13} />
                      Reimprimir
                    </button>
                  )}
                  {etiqueta.bipada_em && (
                    <p className="selo">
                      <Check size={14} />
                      Bipada {dataHora(etiqueta.bipada_em)} · {etiqueta.bipada_por ?? "—"}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      })}

      {createPortal(
        <div className={`impressao-etiquetas-partes modo-${config.modo}`} aria-hidden>
          {etiquetas.map((etiqueta) => (
            <Etiqueta key={etiqueta.id} etiqueta={etiqueta} codigoOc={codigoOc} />
          ))}
        </div>,
        document.body,
      )}
    </div>
  );
}

/** 000001030102 → "000001 03 01 02" (OC, SKU, pacote, parte), mais fácil de ler e digitar. */
function agrupar(codigo: string) {
  const partes = /^(\d{6})(\d{2})(\d{2})(\d{2})$/.exec(codigo);
  return partes ? partes.slice(1).join(" ") : codigo;
}

function Etiqueta({ etiqueta: e, codigoOc }: { etiqueta: EtiquetaParte; codigoOc: string }) {
  return (
    <div className="etiqueta-parte">
      <div className="linha topo">
        <strong>{codigoOc}</strong>
        <strong>
          Pct {e.pacote}/{e.pacotes}
        </strong>
      </div>
      <div className="descricao">
        {e.descricao_resumida} {e.tamanho}
      </div>
      <div className="parte">
        <strong>{e.parte}</strong> x {e.por_peca} = {e.pecas * e.por_peca}
      </div>
      <div className="barras">
        <CodigoBarras texto={e.codigo} />
      </div>
      <div className="codigo">{agrupar(e.codigo)}</div>
    </div>
  );
}
