export const POS_PREFERENCES_KEY = "samul-pos-preferences";
export const POS_PREFERENCES_EVENT = "samul-pos-preferences-change";

/**
 * Receipt print sizes. Thermal widths (58 mm / 80 mm) print a continuous roll
 * receipt; A5 / A4 print the same receipt on a single sheet of paper.
 */
export type ReceiptPrintSize = "58" | "80" | "a5" | "a4";

const printSizes: ReceiptPrintSize[] = ["58", "80", "a5", "a4"];

export type PosPreferences = {
  receiptPrefix: string;
  vatRate: string;
  receiptFooter: string;
  showVat: boolean;
  autoPrint: boolean;
  printSize: ReceiptPrintSize;
  scannerBeep: boolean;
  mpesa: boolean;
  cash: boolean;
  card: boolean;
  lowStock: boolean;
  dailySummary: boolean;
  largeSale: boolean;
};

export const defaultPreferences: PosPreferences = {
  receiptPrefix: "SBH-",
  vatRate: "16",
  receiptFooter: "Thank you for shopping with us — ride safe.",
  showVat: true,
  autoPrint: true,
  printSize: "80",
  scannerBeep: true,
  mpesa: true,
  cash: true,
  card: false,
  lowStock: true,
  dailySummary: true,
  largeSale: false,
};

function normalizePrintSize(value: unknown): ReceiptPrintSize | null {
  return printSizes.includes(value as ReceiptPrintSize) ? (value as ReceiptPrintSize) : null;
}

export function readPosPreferences(): PosPreferences {
  if (typeof window === "undefined") return defaultPreferences;
  try {
    const stored = window.localStorage.getItem(POS_PREFERENCES_KEY);
    if (!stored) return defaultPreferences;
    const parsed = JSON.parse(stored) as
      (Partial<PosPreferences> & { paperWidth?: unknown }) | null;
    if (!parsed) return defaultPreferences;
    // Older builds stored the print size as `paperWidth`; keep those devices working.
    const printSize = normalizePrintSize(parsed.printSize) ?? normalizePrintSize(parsed.paperWidth);
    return {
      ...defaultPreferences,
      ...parsed,
      printSize: printSize ?? defaultPreferences.printSize,
    };
  } catch {
    return defaultPreferences;
  }
}

export function writePosPreferences(preferences: PosPreferences) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(POS_PREFERENCES_KEY, JSON.stringify(preferences));
  window.dispatchEvent(new Event(POS_PREFERENCES_EVENT));
}
