/**
 * Minimal Code 128-B encoder used to print a scannable receipt barcode on
 * thermal paper. No external dependency is required and the output is an SVG
 * so it stays crisp at any printer resolution.
 */
const CODE128_PATTERNS = [
  "212222",
  "222122",
  "222221",
  "121223",
  "121322",
  "131222",
  "122213",
  "122312",
  "132212",
  "221213",
  "221312",
  "231212",
  "112232",
  "122132",
  "122231",
  "113222",
  "123122",
  "123221",
  "223211",
  "221132",
  "221231",
  "213212",
  "223112",
  "312131",
  "311222",
  "321122",
  "321221",
  "312212",
  "322112",
  "322211",
  "212123",
  "212321",
  "232121",
  "111323",
  "131123",
  "131321",
  "112313",
  "132113",
  "132311",
  "211313",
  "231113",
  "231311",
  "112133",
  "112331",
  "132131",
  "113123",
  "113321",
  "133121",
  "313121",
  "211331",
  "231131",
  "213113",
  "213311",
  "213131",
  "311123",
  "311321",
  "331121",
  "312113",
  "312311",
  "332111",
  "314111",
  "221411",
  "431111",
  "111224",
  "111422",
  "121124",
  "121421",
  "141122",
  "141221",
  "112214",
  "112412",
  "122114",
  "122411",
  "142112",
  "142211",
  "241211",
  "221114",
  "413111",
  "241112",
  "134111",
  "111242",
  "121142",
  "121241",
  "114212",
  "124112",
  "124211",
  "411212",
  "421112",
  "421211",
  "212141",
  "214121",
  "412121",
  "111143",
  "111341",
  "131141",
  "114113",
  "114311",
  "411113",
  "411311",
  "113141",
  "114131",
  "311141",
  "411131",
  "211412",
  "211214",
  "211232",
  "2331112",
] as const;

const START_CODE_B = 104;
const STOP = 106;
const QUIET_ZONE_MODULES = 10;

function sanitize(value: string) {
  return Array.from(value)
    .filter((character) => character.charCodeAt(0) >= 32 && character.charCodeAt(0) <= 126)
    .join("");
}

/** Returns the Code 128-B symbol values (start, data, checksum, stop). */
export function encodeCode128B(rawValue: string): number[] {
  const value = sanitize(rawValue.trim());
  if (!value) throw new Error("Barcode value is empty");

  const data = Array.from(value).map((character) => character.charCodeAt(0) - 32);
  const checksum =
    (START_CODE_B + data.reduce((sum, code, index) => sum + code * (index + 1), 0)) % 103;
  return [START_CODE_B, ...data, checksum, STOP];
}

export type BarcodeSvgOptions = {
  height?: number;
  moduleWidth?: number;
  className?: string;
};

export function code128bSvg(rawValue: string, options: BarcodeSvgOptions = {}): string {
  const height = options.height ?? 44;
  const moduleWidth = options.moduleWidth ?? 2;
  const className = options.className ? ` class="${options.className}"` : "";

  const bars: string[] = [];
  let x = QUIET_ZONE_MODULES;

  for (const code of encodeCode128B(rawValue)) {
    const pattern = CODE128_PATTERNS[code];
    if (!pattern) throw new Error(`Unsupported Code 128 value: ${code}`);

    for (let index = 0; index < pattern.length; index += 1) {
      const width = Number(pattern[index] ?? 0);
      if (index % 2 === 0) {
        bars.push(
          `<rect x="${x * moduleWidth}" y="0" width="${width * moduleWidth}" height="${height}" />`,
        );
      }
      x += width;
    }
  }

  const viewWidth = (x + QUIET_ZONE_MODULES) * moduleWidth;

  return `<svg${className} xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Barcode ${escapeAttribute(
    rawValue,
  )}" width="100%" height="${height}" viewBox="0 0 ${viewWidth} ${height}" preserveAspectRatio="none" shape-rendering="crispEdges" style="display:block;margin:0 auto">${bars.join(
    "",
  )}</svg>`;
}

function escapeAttribute(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
