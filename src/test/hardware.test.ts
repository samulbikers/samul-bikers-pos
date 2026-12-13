import { describe, expect, it } from "vitest";

import { findProductByScanCode } from "@/lib/pos/product-lookup";
import { code128bSvg, encodeCode128B } from "@/lib/printing/barcode";
import { buildPrintHtml } from "@/lib/printing/print-document";
import { buildReceipt, receiptToHtml } from "@/lib/receipts/receipt";

const products = [
  { id: "a1", sku: "SB-0045", slug: "top-box", title: "45L Aluminium top box" },
  { id: "a2", sku: "6001234567890", slug: "helmet-lock", title: "Helmet lock" },
];

describe("Barcode scanner lookups", () => {
  it("matches a scanned SKU regardless of case and separators", () => {
    expect(findProductByScanCode(products, "sb-0045")?.id).toBe("a1");
    expect(findProductByScanCode(products, " SB 0045 ")?.id).toBe("a1");
  });

  it("matches an EAN-13 code stored as the SKU", () => {
    expect(findProductByScanCode(products, "6001234567890")?.id).toBe("a2");
  });

  it("tolerates scanners that pad short internal codes with zeros", () => {
    const padded = [{ id: "a3", sku: "45", slug: "pad", title: "Padded product" }];
    expect(findProductByScanCode(padded, "000045")?.id).toBe("a3");
  });

  it("returns undefined for empty or unknown scans", () => {
    expect(findProductByScanCode(products, "  ")).toBeUndefined();
    expect(findProductByScanCode(products, "nope")).toBeUndefined();
  });
});

describe("Code 128 receipt barcode", () => {
  it("encodes a start code, data, checksum and stop symbol", () => {
    expect(encodeCode128B("A")).toEqual([104, 33, 34, 106]);
    expect(() => encodeCode128B("   ")).toThrow(/empty/i);
  });

  it("renders a crisp SVG barcode", () => {
    const svg = code128bSvg("SBH-00045");

    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain('aria-label="Barcode SBH-00045"');
    expect(svg).toContain('shape-rendering="crispEdges"');
    expect((svg.match(/<rect/g) ?? []).length).toBeGreaterThan(20);
  });

  it("prints a scannable barcode on the official receipt", () => {
    const receipt = buildReceipt({
      receipt: "SBH-00045",
      createdAt: "2026-11-21T18:12:00+03:00",
      cashier: "Mary Wanjiku",
      customer: "Kevin Mutua",
      lines: [{ title: "45L Aluminium top box", quantity: 1, unitPrice: 17400, lineTotal: 17400 }],
      subtotal: 17400,
      discount: 0,
      vat: 2784,
      total: 20184,
      paymentMethod: "Cash",
      settings: null,
      branch: "Main branch",
    });

    expect(receiptToHtml(receipt)).toContain('aria-label="Barcode SBH-00045"');
  });
});

describe("Receipt print sizes", () => {
  it("keeps a thermal receipt on one continuous roll", () => {
    const html = buildPrintHtml("Receipt", "<p>Hello</p>", "80");

    expect(html).toContain("@page { size: 80mm auto; margin: 0; }");
    expect(html).toContain("break-inside: avoid");
    expect(html).toContain('data-print-size="80"');
  });

  it("lays out A4 and A5 receipts on a single sheet", () => {
    expect(buildPrintHtml("Receipt", "<p>Hello</p>", "a4")).toContain(
      "@page { size: A4 portrait; margin: 12mm; }",
    );
    expect(buildPrintHtml("Receipt", "<p>Hello</p>", "a5")).toContain(
      "@page { size: A5 portrait; margin: 8mm; }",
    );
  });

  it("uses the compact 58 mm roll layout", () => {
    const html = buildPrintHtml("Receipt", "<p>Hello</p>", "58");

    expect(html).toContain("@page { size: 58mm auto; margin: 0; }");
    expect(html).toContain("font-size: 8px");
    expect(html).toContain('body[data-print-size="58"] .receipt-items .unit-col');
    expect(html).toContain("Bottom padding provides tear/cutter clearance");
  });

  it("uses fixed receipt columns and keeps the barcode tail intact", () => {
    const html = buildPrintHtml("Receipt", "<p>Hello</p>", "80");

    expect(html).toContain(".receipt-items { table-layout: fixed; }");
    expect(html).toContain(".nowrap { white-space: nowrap; }");
    expect(html).toContain(".receipt-end");
    expect(html).toContain("break-inside: avoid");
  });
});
