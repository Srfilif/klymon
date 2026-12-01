import { useCallback, useState, type FormEvent } from 'react';
import { errorText } from './session';

/** Wraps a form submit: prevents default, tracks busy and surfaces API errors. */
export function useFormAction(action: () => Promise<void>): {
  busy: boolean;
  error: string | null;
  onSubmit: (event: FormEvent) => void;
} {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = useCallback(
    (event: FormEvent) => {
      event.preventDefault();
      setBusy(true);
      setError(null);
      action()
        .catch((err: unknown) => setError(errorText(err)))
        .finally(() => setBusy(false));
    },
    [action],
  );

  return { busy, error, onSubmit };
}
