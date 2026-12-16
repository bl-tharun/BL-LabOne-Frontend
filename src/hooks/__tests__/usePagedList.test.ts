// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PagedResponse } from '@/types/api';
import { usePagedList } from '../usePagedList';

interface Item {
  id: string;
  name: string;
}

const makePage = (items: Item[], number = 0, size = 25): PagedResponse<Item> => ({
  content: items,
  page: {
    number,
    size,
    totalElements: items.length,
    totalPages: items.length ? 1 : 0,
  },
});

describe('usePagedList', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('loads the initial page and resets to page 0 on size, sort, q, and filter changes', async () => {
    const fetcher = vi.fn().mockImplementation(async (params) =>
      makePage([{ id: '1', name: `q=${params.q ?? ''}` }], params.page ?? 0, params.size ?? 25)
    );

    const { result } = renderHook(() =>
      usePagedList<Item, { locationId?: string }>(fetcher, {
        initialSort: 'name,asc',
        debounceMs: 0,
      })
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(fetcher).toHaveBeenCalledWith(
      { page: 0, size: 25, sort: 'name,asc', q: '' },
      expect.any(AbortSignal)
    );
    expect(result.current.items).toHaveLength(1);

    act(() => result.current.setPage(2));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(fetcher).toHaveBeenLastCalledWith(
      { page: 2, size: 25, sort: 'name,asc', q: '' },
      expect.any(AbortSignal)
    );

    act(() => result.current.setQ('srm'));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.page).toBe(0);
    expect(fetcher).toHaveBeenLastCalledWith(
      { page: 0, size: 25, sort: 'name,asc', q: 'srm' },
      expect.any(AbortSignal)
    );

    act(() => result.current.setPage(1));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => result.current.setFilters({ locationId: 'loc-1' }));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.page).toBe(0);
    expect(fetcher).toHaveBeenLastCalledWith(
      { page: 0, size: 25, sort: 'name,asc', q: 'srm', locationId: 'loc-1' },
      expect.any(AbortSignal)
    );

    act(() => result.current.setSize(50));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.page).toBe(0);
    expect(result.current.size).toBe(50);

    act(() => result.current.setSort('code,desc'));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(fetcher).toHaveBeenLastCalledWith(
      { page: 0, size: 50, sort: 'code,desc', q: 'srm', locationId: 'loc-1' },
      expect.any(AbortSignal)
    );
  });

  it('debounces q updates when debounceMs > 0', async () => {
    vi.useFakeTimers();
    const fetcher = vi.fn().mockResolvedValue(makePage([]));

    const { result } = renderHook(() => usePagedList<Item>(fetcher, { debounceMs: 250 }));

    await act(async () => {
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.setQ('blr');
    });
    expect(result.current.q).toBe('blr');
    expect(fetcher).toHaveBeenCalledTimes(1);

    await act(async () => {
      vi.advanceTimersByTime(250);
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(fetcher).toHaveBeenLastCalledWith(
      { page: 0, size: 25, sort: undefined, q: 'blr' },
      expect.any(AbortSignal)
    );
  });

  it('marks isNotFound when the API returns 404', async () => {
    const fetcher = vi.fn().mockRejectedValue({ status: 404, message: 'Not found' });
    const { result } = renderHook(() => usePagedList<Item>(fetcher, { debounceMs: 0 }));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isNotFound).toBe(true);
    expect(result.current.error).toEqual({ status: 404, message: 'Not found' });
  });
});
