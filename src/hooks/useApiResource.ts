import { useCallback, useEffect, useRef, useState } from 'react';
import type { ApiError } from '@/types/api';
import { isApiError, isNotFoundError } from '@/utils/problemErrors';

export interface UseApiResourceResult<T> {
  data: T | null;
  setData: React.Dispatch<React.SetStateAction<T | null>>;
  error: ApiError | null;
  isLoading: boolean;
  isNotFound: boolean;
  reload: () => void;
}

export function useApiResource<T>(
  key: string | null,
  fetcher: (signal: AbortSignal) => Promise<T>
): UseApiResourceResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [settledKey, setSettledKey] = useState<string | null>(null);
  const [reloadSeq, setReloadSeq] = useState(0);

  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const activeKey = key ? `${key}::${reloadSeq}` : null;

  useEffect(() => {
    if (!activeKey) return;

    const controller = new AbortController();
    let active = true;

    fetcherRef
      .current(controller.signal)
      .then((res) => {
        if (!active || controller.signal.aborted) return;
        setData(res);
        setError(null);
        setSettledKey(activeKey);
      })
      .catch((err: unknown) => {
        if (!active || controller.signal.aborted) return;
        if ((err as { name?: string })?.name === 'CanceledError') return;
        setError(
          isApiError(err) ? err : { status: 0, message: 'Could not load the requested record.' }
        );
        setSettledKey(activeKey);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [activeKey]);

  const reload = useCallback(() => setReloadSeq((n) => n + 1), []);

  return {
    data,
    setData,
    error,
    isLoading: Boolean(activeKey && settledKey !== activeKey),
    isNotFound: isNotFoundError(error),
    reload,
  };
}
