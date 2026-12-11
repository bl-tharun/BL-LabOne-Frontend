import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ApiError, PagedResponse, PageMetadata, PageQueryParams } from '@/types/api';
import { isApiError, isNotFoundError } from '@/utils/problemErrors';

export type PagedListFetcher<
  TItem,
  TFilters extends Record<string, unknown> = Record<string, never>,
> = (params: PageQueryParams & TFilters, signal?: AbortSignal) => Promise<PagedResponse<TItem>>;

export interface UsePagedListOptions<
  TFilters extends Record<string, unknown> = Record<string, never>,
> {
  initialPage?: number;
  initialSize?: number;
  initialSort?: string;
  initialQ?: string;
  initialFilters?: TFilters;
  debounceMs?: number;
  enabled?: boolean;
}

export interface UsePagedListResult<
  TItem,
  TFilters extends Record<string, unknown> = Record<string, never>,
> {
  items: TItem[];
  pageMeta: PageMetadata;
  page: number;
  size: number;
  sort: string | undefined;
  q: string;
  filters: TFilters;
  isLoading: boolean;
  error: ApiError | null;
  isNotFound: boolean;
  setPage: (page: number) => void;
  setSize: (size: number) => void;
  setSort: (sort: string | undefined) => void;
  setQ: (q: string) => void;
  setFilters: (updater: Partial<TFilters> | ((prev: TFilters) => TFilters)) => void;
  resetFilters: () => void;
  reload: () => void;
}

const DEFAULT_SIZE = 25;
const DEFAULT_DEBOUNCE_MS = 300;
const EMPTY_FILTERS = {} as Record<string, never>;

function toApiError(err: unknown): ApiError {
  if (isApiError(err)) return err;
  return {
    status: 0,
    message: err instanceof Error && err.message ? err.message : 'Could not load records.',
  };
}

export function usePagedList<
  TItem,
  TFilters extends Record<string, unknown> = Record<string, never>,
>(
  fetcher: PagedListFetcher<TItem, TFilters>,
  options: UsePagedListOptions<TFilters> = {}
): UsePagedListResult<TItem, TFilters> {
  const {
    initialPage = 0,
    initialSize = DEFAULT_SIZE,
    initialSort,
    initialQ = '',
    initialFilters = EMPTY_FILTERS as TFilters,
    debounceMs = DEFAULT_DEBOUNCE_MS,
    enabled = true,
  } = options;

  const [page, setPageState] = useState(initialPage);
  const [size, setSizeState] = useState(initialSize);
  const [sort, setSortState] = useState<string | undefined>(initialSort);
  const [q, setQState] = useState(initialQ);
  const [debouncedQ, setDebouncedQ] = useState(initialQ);
  const [filters, setFiltersState] = useState<TFilters>(initialFilters);
  const [reloadSeq, setReloadSeq] = useState(0);

  const [data, setData] = useState<PagedResponse<TItem> | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [settledKey, setSettledKey] = useState<string | null>(null);

  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  useEffect(() => {
    if (debounceMs <= 0) return;
    const timer = window.setTimeout(() => {
      setDebouncedQ(q);
    }, debounceMs);
    return () => window.clearTimeout(timer);
  }, [q, debounceMs]);

  const activeParams = useMemo(
    () =>
      ({
        ...filters,
        page,
        size,
        sort,
        q: debouncedQ,
      }) as PageQueryParams & TFilters,
    [filters, page, size, sort, debouncedQ]
  );

  const requestKey = useMemo(
    () => (enabled ? JSON.stringify({ activeParams, reloadSeq }) : null),
    [enabled, activeParams, reloadSeq]
  );

  useEffect(() => {
    if (!enabled || !requestKey) return;

    const controller = new AbortController();
    let active = true;

    fetcherRef
      .current(activeParams, controller.signal)
      .then((response) => {
        if (!active || controller.signal.aborted) return;
        // After deleting the last row of the last page, step back to the new last page.
        const lastPage = response.page.totalPages - 1;
        if (response.content.length === 0 && lastPage >= 0 && activeParams.page! > lastPage) {
          setPageState(lastPage);
          return;
        }
        setData(response);
        setError(null);
        setSettledKey(requestKey);
      })
      .catch((err: unknown) => {
        if (!active || controller.signal.aborted) return;
        if ((err as { name?: string })?.name === 'CanceledError') return;
        setError(toApiError(err));
        setSettledKey(requestKey);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [enabled, requestKey, activeParams]);

  const setPage = useCallback((nextPage: number) => {
    setPageState(Math.max(0, nextPage));
  }, []);

  const setSize = useCallback((nextSize: number) => {
    setSizeState(nextSize);
    setPageState(0);
  }, []);

  const setSort = useCallback((nextSort: string | undefined) => {
    setSortState(nextSort);
    setPageState(0);
  }, []);

  const setQ = useCallback(
    (nextQ: string) => {
      setQState(nextQ);
      if (debounceMs <= 0) {
        setDebouncedQ(nextQ);
      }
      setPageState(0);
    },
    [debounceMs]
  );

  const setFilters = useCallback(
    (updater: Partial<TFilters> | ((prev: TFilters) => TFilters)) => {
      setFiltersState((prev) =>
        typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }
      );
      setPageState(0);
    },
    []
  );

  const resetFilters = useCallback(() => {
    setQState(initialQ);
    setDebouncedQ(initialQ);
    setFiltersState(initialFilters);
    setSortState(initialSort);
    setPageState(0);
  }, [initialQ, initialFilters, initialSort]);

  const reload = useCallback(() => {
    setReloadSeq((n) => n + 1);
  }, []);

  const pageMeta: PageMetadata = data?.page ?? {
    number: page,
    size,
    totalElements: 0,
    totalPages: 0,
  };

  return {
    items: data?.content ?? [],
    pageMeta,
    page,
    size,
    sort,
    q,
    filters,
    isLoading: Boolean(requestKey && settledKey !== requestKey),
    error,
    isNotFound: isNotFoundError(error),
    setPage,
    setSize,
    setSort,
    setQ,
    setFilters,
    resetFilters,
    reload,
  };
}
