import { readPosPreferences, type PaperWidth } from "@/lib/settings/preferences";

export type PrintOptions = {
  /** Thermal paper width in millimetres. Defaults to the saved till preference. */
  paperWidth?: PaperWidth;
};

function paperMm(paperWidth: PaperWidth) {
  return paperWidth === "58" ? 58 : 80;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Prints HTML to the till printer using a hidden iframe.
 *
 * The document is laid out for direct thermal rolls (58mm or 80mm) with zero
 * page margins, monospace text and no background colours, so Epson/Star/Xprinter
 * class printers produce sharp, correctly sized receipts. The browser's print
 * dialog still appears so the operator can pick the thermal printer; with
 * Chrome/Edge kiosk-printing enabled it prints without a dialog.
 */
export function printDocument(title: string, bodyHtml: string, options: PrintOptions = {}) {
  const paperWidth = options.paperWidth ?? readPosPreferences().paperWidth ?? "80";
  const widthMm = paperMm(paperWidth);
  const frame = document.createElement("iframe");
  frame.title = title;
  frame.style.cssText =
    "position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;pointer-events:none;";
  document.body.appendChild(frame);

  const doc = frame.contentWindow?.document;
  if (!doc) {
    frame.remove();
    return;
  }

  doc.open();
  doc.write(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=${widthMm}mm" />
<title>${escapeHtml(title)}</title>
<style>
  @page { size: ${widthMm}mm auto; margin: 0; }
  * { box-sizing: border-box; }
  html, body {
    width: ${widthMm}mm;
    margin: 0;
    padding: 0;
    background: #fff;
    color: #000;
    font-family: "Courier New", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .sheet { width: 100%; padding: 2mm 2mm 6mm; }
  h1, h2, h3, p { margin: 0; }
  table { width: 100%; border-collapse: collapse; }
  th, td { padding: 2px 0; font-size: 11px; vertical-align: top; word-wrap: break-word; }
  th { text-align: left; border-bottom: 1px dashed #000; }
  .num { text-align: right; white-space: nowrap; }
  .center { text-align: center; }
  .rule { border-top: 1px dashed #000; margin: 6px 0; }
  .muted { color: #000; }
  .total { font-size: 15px; font-weight: 700; }
  svg { max-width: 100%; }
  ${paperWidth === "58" ? ".sheet, th, td { font-size: 9px; }" : ""}
  @media print {
    html, body { width: ${widthMm}mm; }
    body { padding: 0; }
    .no-print { display: none; }
  }
</style>
</head>
<body data-paper="${paperWidth}"><div class="sheet">${bodyHtml}</div></body>
</html>`);
  doc.close();

  window.setTimeout(() => {
    try {
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
    } finally {
      window.setTimeout(() => frame.remove(), 60_000);
    }
  }, 350);
}
