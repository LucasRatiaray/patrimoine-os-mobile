import { useCallback, useEffect, useRef, useState } from 'react';
import { getApiErrorMessage } from '../lib/apiError';

export interface AsyncState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
  refreshing: boolean;
  reload: () => Promise<void>;
  setData: (updater: (current: T | null) => T | null) => void;
}

/**
 * Charge une ressource au montage et expose un rechargement (tirer pour actualiser).
 * `loader` doit être stable : fonction de module ou `useCallback`.
 */
export function useAsync<T>(loader: () => Promise<T>, errorMessage: string): AsyncState<T> {
  const [data, setDataState] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    let cancelled = false;
    loader()
      .then((result) => {
        if (cancelled) return;
        setDataState(result);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getApiErrorMessage(err, errorMessage));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
      mounted.current = false;
    };
  }, [loader, errorMessage]);

  const reload = useCallback(async () => {
    setRefreshing(true);
    try {
      const result = await loader();
      if (!mounted.current) return;
      setDataState(result);
      setError(null);
    } catch (err) {
      if (mounted.current) setError(getApiErrorMessage(err, errorMessage));
    } finally {
      if (mounted.current) setRefreshing(false);
    }
  }, [loader, errorMessage]);

  const setData = useCallback(
    (updater: (current: T | null) => T | null) => setDataState((c) => updater(c)),
    [],
  );

  return { data, error, loading, refreshing, reload, setData };
}
