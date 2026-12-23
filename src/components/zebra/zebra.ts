/**
 * Impressão na Zebra ligada por USB, pelo Zebra Browser Print (programa gratuito da Zebra instalado no PC da
 * impressora). Ele abre um serviço local (127.0.0.1) que recebe o ZPL do navegador e manda para a impressora.
 *
 * A configuração é de cada computador (cada um tem a sua Zebra), por isso fica guardada no navegador, uma por
 * tipo de etiqueta: "parte" (partes da OC e EAN das peças, mesma bobina) e "mae" (etiqueta mãe da OP, maior).
 */

import { api } from "@/api";
import { mensagemDeErro } from "@/shared";

export type TipoEtiqueta = "parte" | "mae";

export const TIPOS_ETIQUETA: Record<TipoEtiqueta, string> = {
  parte: "Partes e EAN",
  mae: "Etiqueta mãe",
};

/** Impressora como o Browser Print descreve (é devolvida igual no envio). */
export interface DispositivoZebra {
  name: string;
  uid: string;
  connection: string;
  deviceType: string;
  provider: string;
  manufacturer: string;
  version?: number;
}

/**
 * zebra: ZPL direto pelo Browser Print (recomendado).
 * navegador: janela de impressão do navegador, uma etiqueta por página (driver ZDesigner do Windows).
 * a4: folha A4 com 3 × 8 etiquetas (teste sem a Zebra).
 */
export type ModoImpressao = "zebra" | "navegador" | "a4";

export interface ConfigImpressora {
  modo: ModoImpressao;
  dispositivo: DispositivoZebra | null;
  dpi: 203 | 300;
  /** Tamanho de UMA etiqueta (mm), como está na bobina (largura × altura). */
  largura: number;
  altura: number;
  /** Etiquetas por linha da bobina (transversal) e a lacuna entre elas (mm). */
  colunas: number;
  lacuna: number;
  /** Conteúdo girado 90°: em etiqueta "em pé" (30 × 50), o código de barras usa o lado maior. */
  girar: boolean;
  /** Deslocamento da etiqueta em mm (positivo: direita / para baixo). */
  x: number;
  y: number;
  /** -30 a 30, somado ao escurecimento da impressora. */
  escuro: number;
}

const CHAVES: Record<TipoEtiqueta, string> = {
  parte: "hub.impressora.etiquetas",
  mae: "hub.impressora.etiqueta-mae",
};
/** Padrão: a bobina da ZD220 (3 etiquetas de 30 × 50 mm por linha, 3 mm de lacuna, conteúdo girado). */
export const CONFIG_PADRAO: ConfigImpressora = {
  modo: "a4",
  dispositivo: null,
  dpi: 203,
  largura: 30,
  altura: 50,
  colunas: 3,
  lacuna: 3,
  girar: true,
  x: 0,
  y: 0,
  escuro: 0,
};

/** Largura máxima de impressão da ZD220 (cabeçote de 4"). */
export const LARGURA_MAXIMA_MM = 104;

export const larguraBobina = (c: ConfigImpressora) => c.largura * c.colunas + c.lacuna * (c.colunas - 1);

function lerGuardada(tipo: TipoEtiqueta): Partial<ConfigImpressora> | null {
  try {
    const bruto = localStorage.getItem(CHAVES[tipo]);
    return bruto ? (JSON.parse(bruto) as Partial<ConfigImpressora>) : null;
  } catch {
    return null;
  }
}

/**
 * Configuração guardada neste computador. A da etiqueta mãe só sai pela Zebra e, enquanto não for salva,
 * usa a mesma impressora das partes com uma etiqueta de 100 × 60 mm, uma por linha (tamanho ainda a definir).
 */
export function lerConfig(tipo: TipoEtiqueta = "parte"): ConfigImpressora {
  const parte = { ...CONFIG_PADRAO, ...lerGuardada("parte") };
  if (tipo === "parte") return parte;
  const padraoMae: ConfigImpressora = {
    ...parte,
    largura: 100,
    altura: 60,
    colunas: 1,
    lacuna: 0,
    girar: false,
  };
  return { ...padraoMae, ...lerGuardada("mae"), modo: "zebra" };
}

export function salvarConfig(config: ConfigImpressora, tipo: TipoEtiqueta = "parte") {
  try {
    localStorage.setItem(CHAVES[tipo], JSON.stringify(config));
  } catch {
    // navegador sem armazenamento (aba anônima bloqueada): vale só enquanto a página estiver aberta
  }
}

/** Parâmetros dos ajustes para o backend montar o ZPL. */
export function parametrosZpl(config: ConfigImpressora, extra: Record<string, string> = {}) {
  return new URLSearchParams({
    dpi: String(config.dpi),
    largura: String(config.largura),
    altura: String(config.altura),
    colunas: String(config.colunas),
    lacuna: String(config.lacuna),
    girar: config.girar ? "1" : "0",
    x: String(config.x),
    y: String(config.y),
    escuro: String(config.escuro),
    ...extra,
  }).toString();
}

export interface Zpl {
  zpl: string;
  quantidade: number;
}

/** Uma linha da bobina com etiquetas de teste em ZPL (tipo parte, ean ou mae), para configurar a Zebra. */
export function buscarZplTeste(parametros: string) {
  return api.get<Zpl>(`/producao/ocs/etiqueta-teste-zpl/?${parametros}`);
}

/** Página em https (produção) só pode chamar o Browser Print em https (porta 9101). */
function base() {
  return window.location.protocol === "https:" ? "https://127.0.0.1:9101" : "http://127.0.0.1:9100";
}

export class ErroZebra extends Error {}

/** Mensagem para a tela: a do Browser Print/impressora quando for dela, senão a padrão da API. */
export function mensagemZebra(erro: unknown, padrao: string) {
  return erro instanceof ErroZebra ? erro.message : mensagemDeErro(erro, padrao);
}

const SEM_BROWSER_PRINT =
  "Não consegui falar com o Zebra Browser Print neste computador. Confira: 1) ele está instalado e aberto " +
  "(ícone perto do relógio); 2) o Chrome não bloqueou o acesso a apps deste dispositivo (cadeado ao lado do " +
  "endereço > Acesso à rede local > Permitir); 3) abra https://127.0.0.1:9101/ssl_support uma vez e aceite o " +
  "certificado; 4) na primeira vez, aceite no Browser Print o pedido de acesso do HUB.";

async function chamar(caminho: string, corpo?: string): Promise<Response> {
  try {
    // Corpo em texto puro (sem Content-Type JSON) para o navegador não precisar de pré-verificação (CORS).
    return await fetch(`${base()}${caminho}`, { method: corpo === undefined ? "GET" : "POST", body: corpo });
  } catch {
    throw new ErroZebra(SEM_BROWSER_PRINT);
  }
}

/** Impressoras que o Browser Print enxerga neste computador. */
export async function listarImpressoras(): Promise<DispositivoZebra[]> {
  const resposta = await chamar("/available");
  if (!resposta.ok) throw new ErroZebra(`O Browser Print respondeu ${resposta.status}.`);
  const dados = (await resposta.json()) as { printer?: DispositivoZebra[] };
  return dados.printer ?? [];
}

/** Manda o ZPL para a impressora escolhida. */
export async function imprimirZpl(dispositivo: DispositivoZebra | null, zpl: string) {
  if (!dispositivo) throw new ErroZebra("Escolha a impressora em Configurar impressora.");
  const resposta = await chamar("/write", JSON.stringify({ device: dispositivo, data: zpl }));
  if (!resposta.ok) {
    const texto = await resposta.text().catch(() => "");
    throw new ErroZebra(`A impressora não aceitou a etiqueta${texto ? `: ${texto}` : ""}.`);
  }
}
