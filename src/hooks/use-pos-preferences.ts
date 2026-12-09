import { useCallback, useEffect, useState } from "react";

import {
  POS_PREFERENCES_EVENT,
  defaultPreferences,
  readPosPreferences,
  writePosPreferences,
  type PosPreferences,
} from "@/lib/settings/preferences";

export function usePosPreferences() {
  const [preferences, setPreferences] = useState<PosPreferences>(defaultPreferences);

  useEffect(() => {
    const sync = () => setPreferences(readPosPreferences());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(POS_PREFERENCES_EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(POS_PREFERENCES_EVENT, sync);
    };
  }, []);

  const update = useCallback((patch: Partial<PosPreferences>) => {
    setPreferences((current) => {
      const next = { ...current, ...patch };
      writePosPreferences(next);
      return next;
    });
  }, []);

  return { preferences, update };
}
