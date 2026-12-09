import { code128bSvg } from "@/lib/printing/barcode";
import { printDocument } from "@/lib/printing/print-document";

/**
 * Prints a small calibration page so a cashier can confirm paper width,
 * alignment and barcode quality before going live on a new thermal printer.
 */
export function printTestPage(businessName = "SAMUL BIKERS POS") {
  const body = `<div style="text-align:center">
    <h1 style="font-size:15px;font-weight:700">${escapeHtml(businessName.toUpperCase())}</h1>
    <p style="font-size:12px;font-weight:700">PRINTER TEST PAGE</p>
  </div>
  <div class="rule"></div>
  <table>
    <tr><td class="muted">Printed</td><td class="num">${escapeHtml(new Date().toLocaleString("en-KE"))}</td></tr>
    <tr><td class="muted">Paper</td><td class="num">Thermal roll</td></tr>
  </table>
  <div class="rule"></div>
  <p class="center" style="font-size:10px">0123456789 ABCDEFGHIJKLMNOPQRSTUVWXYZ</p>
  <p class="center" style="font-size:10px">abcdefghijklmnopqrstuvwxyz .,-/()#&amp;</p>
  <div class="rule"></div>
  <table>
    <tr><td>Left aligned</td><td class="num">Right aligned</td></tr>
    <tr><td colspan="2" class="center">Centred text</td></tr>
  </table>
  <div class="rule"></div>
  ${code128bSvg("SAMUL-POS-TEST", { height: 46 })}
  <p class="center" style="font-size:10px;letter-spacing:1px">SAMUL-POS-TEST</p>
  <div class="rule"></div>
  <p class="center" style="font-size:9px">If this page is cut off, change the paper width in Settings.</p>`;

  printDocument("Printer test page", body);
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
