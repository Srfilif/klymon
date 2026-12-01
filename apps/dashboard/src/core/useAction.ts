import { useCallback, useRef, useState } from 'react';
import { errorText } from './session';

export interface ActionState {
  busy: boolean;
  error: string | null;
  /** Runs `task`; resolves to its value, or undefined when it threw (the error is kept in `error`). */
  run: <T>(task: () => Promise<T>) => Promise<T | undefined>;
  clearError: () => void;
}

/** Busy + error tracking for any async user action (buttons, dialogs, inline forms). */
export function useAction(): ActionState {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);

  const run = useCallback(async <T,>(task: () => Promise<T>): Promise<T | undefined> => {
    if (inFlight.current) return undefined;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      return await task();
    } catch (err) {
      setError(errorText(err));
      return undefined;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);
  return { busy, error, run, clearError };
}
