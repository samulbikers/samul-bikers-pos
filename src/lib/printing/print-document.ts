import { readPosPreferences, type ReceiptPrintSize } from "@/lib/settings/preferences";

export type PrintOptions = {
  /** Receipt print size. Defaults to the saved till preference. */
  printSize?: ReceiptPrintSize;
};

type PageLayout = {
  pageSize: string;
  margin: string;
  bodyWidth: string;
  baseFont: string;
  detailFont: string;
  totalFont: string;
  sheetPadding: string;
};

function layoutFor(printSize: ReceiptPrintSize): PageLayout {
  switch (printSize) {
    case "58":
      return {
        pageSize: "58mm auto",
        margin: "0",
        bodyWidth: "58mm",
        baseFont: "9px",
        detailFont: "8px",
        totalFont: "12px",
        sheetPadding: "2mm 2mm 6mm",
      };
    case "a5":
      return {
        pageSize: "A5 portrait",
        margin: "8mm",
        bodyWidth: "auto",
        baseFont: "10px",
        detailFont: "10px",
        totalFont: "15px",
        sheetPadding: "0",
      };
    case "a4":
      return {
        pageSize: "A4 portrait",
        margin: "12mm",
        bodyWidth: "auto",
        baseFont: "11px",
        detailFont: "10px",
        totalFont: "16px",
        sheetPadding: "0",
      };
    default:
      return {
        pageSize: "80mm auto",
        margin: "0",
        bodyWidth: "80mm",
        baseFont: "11px",
        detailFont: "10px",
        totalFont: "15px",
        sheetPadding: "2mm 2mm 6mm",
      };
  }
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildPrintHtml(
  title: string,
  bodyHtml: string,
  printSize: ReceiptPrintSize,
): string {
  const layout = layoutFor(printSize);
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width" />
<title>${escapeHtml(title)}</title>
<style>
  @page { size: ${layout.pageSize}; margin: ${layout.margin}; }
  * { box-sizing: border-box; }
  html, body {
    width: ${layout.bodyWidth};
    margin: 0;
    padding: 0;
    background: #fff;
    color: #000;
    font-family: "Courier New", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
    font-size: ${layout.baseFont};
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .sheet {
    width: 100%;
    padding: ${layout.sheetPadding};
    overflow: visible;
  }
  h1, h2, h3, p { margin: 0; }
  table { width: 100%; border-collapse: collapse; }
  th, td {
    padding: 2px 0;
    font-size: ${layout.detailFont};
    vertical-align: top;
    word-wrap: break-word;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  th { text-align: left; border-bottom: 1px dashed #000; }
  .num { text-align: right; overflow-wrap: anywhere; }
  .nowrap { white-space: nowrap; }
  .center { text-align: center; }
  .rule { border-top: 1px dashed #000; margin: 6px 0; page-break-after: avoid; }
  .muted { color: #000; }
  .total { font-size: ${layout.totalFont}; font-weight: 700; }
  .receipt-meta td:first-child { width: 36%; }
  .receipt-items { table-layout: fixed; }
  .receipt-items .item-col { width: 36%; }
  .receipt-items .qty-col { width: 10%; }
  .receipt-items .unit-col, .receipt-items .total-col { width: 27%; }
  .receipt-items th, .receipt-items td { font-size: ${layout.detailFont}; }
  .receipt-items tbody tr { break-inside: avoid; page-break-inside: avoid; }
  .receipt-summary td:first-child { width: 48%; }
  .receipt-summary td:last-child { width: 52%; }
  .receipt-payment td:first-child { width: 30%; }
  .receipt-payment td:last-child { width: 70%; }
  .receipt-end {
    /* Keep footer + barcode together at the receipt tail, without ejecting a new page. */
    break-inside: avoid;
    page-break-inside: avoid;
    padding-bottom: 2mm;
  }
  .receipt-barcode { margin-top: 4mm; }
  .receipt-barcode svg { display: block; width: 100%; max-width: 100%; height: auto; }
  /* Bottom padding provides tear/cutter clearance; the printer driver controls the actual cut. */
  @media print {
    html, body { padding: 0; }
    .sheet { break-inside: auto; page-break-inside: auto; }
    .no-print { display: none; }
  }
  body[data-print-size="58"] .receipt-items .item-col { width: 28%; }
  body[data-print-size="58"] .receipt-items .qty-col { width: 10%; }
  body[data-print-size="58"] .receipt-items .unit-col,
  body[data-print-size="58"] .receipt-items .total-col { width: 31%; }
</style>
</head>
<body data-print-size="${printSize}"><div class="sheet">${bodyHtml}</div></body>
</html>`;
}

/**
 * Prints HTML to the receipt printer using a hidden iframe.
 *
 * Thermal sizes (58 mm / 80 mm) lay the receipt out edge to edge on a
 * continuous roll; A5 / A4 print the same receipt on a single sheet. The sheet
 * never breaks across pages, so a receipt always prints as one piece.
 * With Chrome/Edge kiosk-printing enabled it prints without a dialog.
 */
export function printDocument(title: string, bodyHtml: string, options: PrintOptions = {}) {
  const printSize = options.printSize ?? readPosPreferences().printSize ?? "80";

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
  doc.write(buildPrintHtml(title, bodyHtml, printSize));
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
