import { useCallback, useEffect, useRef, useState } from 'react';
import type { KlymonClient } from '@klymon/api-client';
import { errorText, useSession } from './session';

export interface Resource<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
  /** Fetches again, keeping the current data on screen until the new one arrives. */
  reload: () => Promise<void>;
  /** Replaces the cached data locally (optimistic updates). */
  setData: (next: T | ((current: T | null) => T | null)) => void;
}

/**
 * Loads data on mount and on demand, and guards against updates after unmount.
 * `load` may be an inline closure: only the latest one is used.
 */
export function useApiResource<T>(load: (client: KlymonClient) => Promise<T>): Resource<T> {
  const { client } = useSession();
  const loadRef = useRef(load);
  loadRef.current = load;
  const alive = useRef(true);
  const [state, setState] = useState<{ data: T | null; error: string | null; loading: boolean }>({ data: null, error: null, loading: true });

  const run = useCallback(async () => {
    try {
      const data = await loadRef.current(client);
      if (alive.current) setState({ data, error: null, loading: false });
    } catch (err) {
      if (alive.current) setState((current) => ({ data: current.data, error: errorText(err), loading: false }));
    }
  }, [client]);

  useEffect(() => {
    alive.current = true;
    void run();
    return () => {
      alive.current = false;
    };
  }, [run]);

  const setData = useCallback((next: T | ((current: T | null) => T | null)) => {
    setState((current) => ({ ...current, data: typeof next === 'function' ? (next as (c: T | null) => T | null)(current.data) : next }));
  }, []);

  return { ...state, reload: run, setData };
}
