/**
 * Código de barras Code 128 (conjunto B: letras, números e símbolos ASCII), desenhado em SVG.
 * Lido por qualquer leitor/coletor. Usado nas etiquetas das caixas (CX00001...).
 */

// Larguras barra/espaço de cada símbolo (0–102 dados, 103–105 starts A/B/C, 106 stop).
const PADROES = [
  "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213",
  "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132",
  "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211",
  "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313",
  "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331",
  "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111",
  "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214",
  "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111",
  "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141",
  "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141",
  "114131", "311141", "411131", "211412", "211214", "211232", "2331112",
]; // prettier-ignore

const START_B = 104;
const STOP = 106;

/** Sequência de larguras (módulos) alternando barra e espaço, começando por barra. */
function larguras(texto: string): number[] {
  const valores = [...texto].map((letra) => {
    const valor = letra.charCodeAt(0) - 32;
    if (valor < 0 || valor > 95) throw new Error(`Caractere fora do Code 128 B: ${letra}`);
    return valor;
  });
  const verificador = valores.reduce((soma, valor, i) => soma + valor * (i + 1), START_B) % 103;
  return [START_B, ...valores, verificador, STOP].flatMap((s) => [...PADROES[s]].map(Number));
}

/** SVG do código de barras (sem o texto). Altura em módulos; escala livre pelo CSS. */
export function CodigoBarras({ texto, altura = 40 }: { texto: string; altura?: number }) {
  const barras: { x: number; largura: number }[] = [];
  let x = 10; // zona de silêncio (10 módulos) antes e depois
  larguras(texto).forEach((largura, i) => {
    if (i % 2 === 0) barras.push({ x, largura });
    x += largura;
  });
  const total = x + 10;
  return (
    <svg
      viewBox={`0 0 ${total} ${altura}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={`Código de barras ${texto}`}
      shapeRendering="crispEdges"
    >
      {barras.map((b) => (
        <rect key={b.x} x={b.x} y={0} width={b.largura} height={altura} fill="#000" />
      ))}
    </svg>
  );
}
