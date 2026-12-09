import { readPosPreferences } from "@/lib/settings/preferences";

let audioContext: AudioContext | null = null;

function context() {
  if (typeof window === "undefined") return null;
  if (!audioContext) {
    const AudioCtor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    audioContext = new AudioCtor();
  }
  return audioContext;
}

function tone(frequency: number, durationSeconds: number) {
  const ctx = context();
  if (!ctx) return;
  if (ctx.state === "suspended") void ctx.resume();

  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = "square";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationSeconds);

  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start();
  oscillator.stop(ctx.currentTime + durationSeconds + 0.01);
}

/**
 * Short high-pitched confirmation tone, similar to a supermarket barcode scanner.
 * Safe to call from click/Enter handlers; silently ignores unsupported browsers.
 */
export function playScanBeep() {
  if (!readPosPreferences().scannerBeep) return;
  try {
    tone(1800, 0.09);
  } catch {
    // Audio is a convenience only; never block a sale.
  }
}

/** Low double tone for a barcode that could not be matched. */
export function playErrorBeep() {
  if (!readPosPreferences().scannerBeep) return;
  try {
    tone(320, 0.12);
    window.setTimeout(() => tone(240, 0.16), 140);
  } catch {
    // Audio is a convenience only; never block a sale.
  }
}
