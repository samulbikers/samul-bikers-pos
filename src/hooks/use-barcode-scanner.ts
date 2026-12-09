import { useEffect, useRef } from "react";

type BarcodeScannerOptions = {
  onScan: (code: string) => void;
  enabled?: boolean;
  /** Minimum code length before an Enter keystroke is treated as a scan. */
  minLength?: number;
  /** Maximum gap between keystrokes for them to belong to one scan. */
  maxGapMs?: number;
};

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

/**
 * Listens for keyboard-wedge barcode scanner input (USB/Bluetooth HID).
 *
 * Scanners type the barcode followed by Enter. When focus is not inside a form
 * field this hook buffers the rapid keystrokes and resolves the code on Enter,
 * so scanning keeps working after a cashier clicks a product tile or a dialog
 * closes. The dedicated scan input on the POS handles its own Enter key.
 */
export function useBarcodeScanner({
  onScan,
  enabled = true,
  minLength = 4,
  maxGapMs = 120,
}: BarcodeScannerOptions) {
  const buffer = useRef("");
  const lastKeyAt = useRef(0);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  useEffect(() => {
    if (!enabled) return;

    const reset = () => {
      buffer.current = "";
      lastKeyAt.current = 0;
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isEditableTarget(event.target)) return;

      const now = performance.now();
      if (event.key === "Enter" || event.key === "Tab") {
        const code = buffer.current;
        reset();
        if (code.length >= minLength) {
          event.preventDefault();
          onScanRef.current(code);
        }
        return;
      }

      // Scanners may emit modifier keystrokes for uppercase codes; keep the buffer.
      if (
        event.key === "Shift" ||
        event.key === "Control" ||
        event.key === "Alt" ||
        event.key === "Meta" ||
        event.key === "CapsLock"
      ) {
        return;
      }

      if (event.key.length !== 1) {
        reset();
        return;
      }

      if (now - lastKeyAt.current > maxGapMs) {
        buffer.current = "";
      }
      buffer.current += event.key;
      lastKeyAt.current = now;
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled, minLength, maxGapMs]);
}
