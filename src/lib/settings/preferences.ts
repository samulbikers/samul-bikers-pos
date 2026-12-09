export const POS_PREFERENCES_KEY = "samul-pos-preferences";
export const POS_PREFERENCES_EVENT = "samul-pos-preferences-change";

export type PaperWidth = "58" | "80";

export type PosPreferences = {
  receiptPrefix: string;
  vatRate: string;
  receiptFooter: string;
  showVat: boolean;
  autoPrint: boolean;
  paperWidth: PaperWidth;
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
  receiptFooter: "Asante sana · Ride safe",
  showVat: true,
  autoPrint: true,
  paperWidth: "80",
  scannerBeep: true,
  mpesa: true,
  cash: true,
  card: false,
  lowStock: true,
  dailySummary: true,
  largeSale: false,
};

export function readPosPreferences(): PosPreferences {
  if (typeof window === "undefined") return defaultPreferences;
  try {
    const stored = window.localStorage.getItem(POS_PREFERENCES_KEY);
    if (!stored) return defaultPreferences;
    const parsed = JSON.parse(stored) as Partial<PosPreferences> | null;
    return { ...defaultPreferences, ...parsed };
  } catch {
    return defaultPreferences;
  }
}

export function writePosPreferences(preferences: PosPreferences) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(POS_PREFERENCES_KEY, JSON.stringify(preferences));
  window.dispatchEvent(new Event(POS_PREFERENCES_EVENT));
}
