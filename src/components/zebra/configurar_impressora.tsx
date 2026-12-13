import { mensagemDeErro } from "@/shared";
import { RefreshCw } from "lucide-react";
import { useState } from "react";

import { JanelaFormulario } from "@/components/janela_formulario/janela_formulario";

import {
  buscarZplTeste,
  imprimirZpl,
  LARGURA_MAXIMA_MM,
  larguraBobina,
  listarImpressoras,
  parametrosZpl,
  lerConfig,
  salvarConfig,
  TIPOS_ETIQUETA,
  type ConfigImpressora,
  type DispositivoZebra,
  type ModoImpressao,
  type TipoEtiqueta,
} from "./zebra";

import "./zebra.css";

const MODOS: { valor: ModoImpressao; titulo: string; descricao: string }[] = [
  {
    valor: "zebra",
    titulo: "Zebra (Browser Print)",
    descricao: "Manda direto para a Zebra, sem janela de impressão. Precisa do Zebra Browser Print neste PC.",
  },
  {
    valor: "navegador",
    titulo: "Zebra pelo driver do Windows",
    descricao:
      "Abre a janela de impressão: escolha a Zebra (ZDesigner) e o papel 50 × 30 mm, margens nenhuma.",
  },
  { valor: "a4", titulo: "Folha A4 (teste)", descricao: "3 × 8 etiquetas por folha, em impressora comum." },
];

/** O que a etiqueta de teste de cada configuração imprime (a bobina "parte" também é a do EAN). */
const TESTES: Record<TipoEtiqueta, { tipo: string; aviso: string }[]> = {
  parte: [
    { tipo: "parte", aviso: "Teste da parte enviado (uma linha da bobina). Bipe os códigos para conferir." },
    { tipo: "ean", aviso: "Teste do EAN enviado (uma linha da bobina). Bipe os códigos para conferir." },
  ],
  mae: [{ tipo: "mae", aviso: "Teste da etiqueta mãe enviado. Bipe o código da OP para conferir." }],
};

type Configs = Partial<Record<TipoEtiqueta, ConfigImpressora>>;

interface Props {
  /** Tipos de etiqueta que a tela imprime (com mais de um, a janela mostra uma aba para cada). */
  tipos?: TipoEtiqueta[];
  aoSalvar: (configs: Configs) => void;
  aoFechar: () => void;
}

/** Configuração da impressora das etiquetas deste computador (fica guardada no navegador, uma por tipo). */
export function ConfigurarImpressora({ tipos = ["parte"], aoSalvar, aoFechar }: Props) {
  const [tipo, setTipo] = useState<TipoEtiqueta>(tipos[0]);
  const [configs, setConfigs] = useState<Configs>(() =>
    Object.fromEntries(tipos.map((t) => [t, lerConfig(t)])),
  );
  const config = configs[tipo] ?? lerConfig(tipo);
  const [impressoras, setImpressoras] = useState<DispositivoZebra[] | null>(null);
  const [procurando, setProcurando] = useState(false);
  const [testando, setTestando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  function mudar<K extends keyof ConfigImpressora>(campo: K, valor: ConfigImpressora[K]) {
    setConfigs((atual) => ({ ...atual, [tipo]: { ...(atual[tipo] ?? config), [campo]: valor } }));
  }

  async function procurar() {
    setErro(null);
    setAviso(null);
    setProcurando(true);
    try {
      const achadas = await listarImpressoras();
      setImpressoras(achadas);
      if (achadas.length === 1) mudar("dispositivo", achadas[0]);
      if (!achadas.length)
        setAviso("O Browser Print está aberto, mas não achou nenhuma impressora. Confira o cabo USB.");
    } catch (e) {
      setErro(mensagemDeErro(e, "Não foi possível procurar as impressoras."));
    } finally {
      setProcurando(false);
    }
  }

  async function testar(teste: { tipo: string; aviso: string }) {
    setErro(null);
    setAviso(null);
    setTestando(true);
    try {
      const { zpl } = await buscarZplTeste(parametrosZpl(config, { tipo: teste.tipo }));
      await imprimirZpl(config.dispositivo, zpl);
      setAviso(teste.aviso);
    } catch (e) {
      setErro(mensagemDeErro(e, "Não foi possível imprimir o teste."));
    } finally {
      setTestando(false);
    }
  }

  const lista = impressoras ?? (config.dispositivo ? [config.dispositivo] : []);
  const bobina = larguraBobina(config);
  const numero = (valor: string, minimo: number, maximo: number, padrao: number) => {
    const n = Number(valor.replace(",", "."));
    return Number.isFinite(n) && valor !== "" ? Math.min(maximo, Math.max(minimo, n)) : padrao;
  };

  return (
    <JanelaFormulario
      aberta
      titulo="Impressora das etiquetas (este computador)"
      erro={erro}
      aoSalvar={() => {
        for (const [t, c] of Object.entries(configs)) salvarConfig(c, t as TipoEtiqueta);
        aoSalvar(configs);
      }}
      aoFechar={aoFechar}
    >
      {tipos.length > 1 && (
        <div className="tipos-etiqueta" role="group" aria-label="Etiqueta">
          {tipos.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={t === tipo}
              onClick={() => {
                setTipo(t);
                setAviso(null);
                setErro(null);
              }}
            >
              {TIPOS_ETIQUETA[t]}
            </button>
          ))}
        </div>
      )}

      {tipo === "mae" ? (
        <p className="ajuda-zebra">A etiqueta mãe sai só pela Zebra (Browser Print).</p>
      ) : (
        <fieldset className="campo modos-impressao">
          <legend>Como imprimir</legend>
          {MODOS.map((m) => (
            <label key={m.valor} className={config.modo === m.valor ? "escolhido" : undefined}>
              <input
                type="radio"
                name="modo-impressao"
                checked={config.modo === m.valor}
                onChange={() => mudar("modo", m.valor)}
              />
              <span>
                <strong>{m.titulo}</strong>
                <small>{m.descricao}</small>
              </span>
            </label>
          ))}
        </fieldset>
      )}

      {config.modo === "zebra" && (
        <>
          <div className="campo">
            <label htmlFor="zebra-impressora">Impressora</label>
            <div className="linha-impressora">
              <select
                id="zebra-impressora"
                value={config.dispositivo?.uid ?? ""}
                onChange={(e) => mudar("dispositivo", lista.find((d) => d.uid === e.target.value) ?? null)}
              >
                <option value="">{lista.length ? "Escolha…" : "Clique em Procurar"}</option>
                {lista.map((d) => (
                  <option key={d.uid} value={d.uid}>
                    {d.name} ({d.connection})
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="botao botao-secundario"
                onClick={procurar}
                disabled={procurando}
              >
                <RefreshCw size={16} />
                {procurando ? "Procurando…" : "Procurar"}
              </button>
            </div>
          </div>

          <fieldset className="campo bobina-zebra">
            <legend>Bobina</legend>
            <div className="ajustes-zebra">
              <div className="campo">
                <label htmlFor="zebra-largura">Largura (mm)</label>
                <input
                  id="zebra-largura"
                  type="number"
                  min={10}
                  max={110}
                  value={config.largura}
                  onChange={(e) => mudar("largura", numero(e.target.value, 10, 110, config.largura))}
                />
              </div>
              <div className="campo">
                <label htmlFor="zebra-altura">Altura (mm)</label>
                <input
                  id="zebra-altura"
                  type="number"
                  min={10}
                  max={150}
                  value={config.altura}
                  onChange={(e) => mudar("altura", numero(e.target.value, 10, 150, config.altura))}
                />
              </div>
              <div className="campo">
                <label htmlFor="zebra-colunas">Etiquetas por linha</label>
                <input
                  id="zebra-colunas"
                  type="number"
                  min={1}
                  max={5}
                  value={config.colunas}
                  onChange={(e) => mudar("colunas", Math.round(numero(e.target.value, 1, 5, config.colunas)))}
                />
              </div>
              <div className="campo">
                <label htmlFor="zebra-lacuna">Lacuna entre elas (mm)</label>
                <input
                  id="zebra-lacuna"
                  type="number"
                  step={0.5}
                  min={0}
                  max={20}
                  disabled={config.colunas < 2}
                  value={config.lacuna}
                  onChange={(e) => mudar("lacuna", numero(e.target.value, 0, 20, config.lacuna))}
                />
              </div>
            </div>
            <label className="girar-zebra">
              <input
                type="checkbox"
                checked={config.girar}
                onChange={(e) => mudar("girar", e.target.checked)}
              />
              Girar conteúdo 90° (texto + código de barras)
            </label>
            <p className={bobina > LARGURA_MAXIMA_MM ? "erro-campo" : "ajuda-zebra"}>
              {config.colunas > 1
                ? `Bobina ${config.colunas} por linha: ${config.colunas} × ${config.largura} mm + ${config.colunas - 1} × ${config.lacuna} mm = ${bobina} mm de largura. `
                : `Etiqueta ${config.largura} × ${config.altura} mm. `}
              {bobina > LARGURA_MAXIMA_MM
                ? `Passa da largura máxima da Zebra (${LARGURA_MAXIMA_MM} mm).`
                : config.girar
                  ? "Conteúdo girado: o código de barras corre ao longo da altura da etiqueta."
                  : "Conteúdo normal: o código de barras corre ao longo da largura."}
            </p>
          </fieldset>

          <div className="ajustes-zebra">
            <div className="campo">
              <label htmlFor="zebra-dpi">Resolução</label>
              <select
                id="zebra-dpi"
                value={config.dpi}
                onChange={(e) => mudar("dpi", Number(e.target.value) as 203 | 300)}
              >
                <option value={203}>203 dpi</option>
                <option value={300}>300 dpi</option>
              </select>
            </div>
            <div className="campo">
              <label htmlFor="zebra-x">Mover → (mm)</label>
              <input
                id="zebra-x"
                type="number"
                step={0.5}
                min={-10}
                max={10}
                value={config.x}
                onChange={(e) => mudar("x", Number(e.target.value) || 0)}
              />
            </div>
            <div className="campo">
              <label htmlFor="zebra-y">Mover ↓ (mm)</label>
              <input
                id="zebra-y"
                type="number"
                step={0.5}
                min={-10}
                max={10}
                value={config.y}
                onChange={(e) => mudar("y", Number(e.target.value) || 0)}
              />
            </div>
            <div className="campo">
              <label htmlFor="zebra-escuro">Escurecer</label>
              <input
                id="zebra-escuro"
                type="number"
                step={1}
                min={-30}
                max={30}
                value={config.escuro}
                onChange={(e) => mudar("escuro", Number(e.target.value) || 0)}
              />
            </div>
          </div>

          <div className="testes-zebra">
            {TESTES[tipo].map((teste) => (
              <button
                key={teste.tipo}
                type="button"
                className="botao botao-secundario"
                onClick={() => testar(teste)}
                disabled={testando || !config.dispositivo}
              >
                {testando
                  ? "Enviando…"
                  : TESTES[tipo].length > 1
                    ? `Testar etiqueta ${teste.tipo === "ean" ? "do EAN" : "da parte"}`
                    : "Imprimir etiqueta de teste"}
              </button>
            ))}
          </div>
          {aviso && <p className="aviso-zebra">{aviso}</p>}
          <p className="ajuda-zebra">
            Na primeira vez: instale o <strong>Zebra Browser Print</strong> (site da Zebra, gratuito) neste
            PC, abra e aceite o pedido de acesso do HUB. Etiqueta torta ou cortada: ajuste "Mover" e teste de
            novo.
          </p>
        </>
      )}
    </JanelaFormulario>
  );
}
