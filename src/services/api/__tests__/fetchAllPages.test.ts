import { describe, expect, it, vi } from 'vitest';
import { fetchAllPages } from '../fetchAllPages';

describe('fetchAllPages', () => {
  it('requests pages of 100 until the last page', async () => {
    const list = vi.fn((params?: { page?: number; size?: number; status?: string }) =>
      Promise.resolve({
        content: [`item-${params?.page}`],
        page: { size: 100, number: params?.page ?? 0, totalElements: 250, totalPages: 3 },
      })
    );

    const items = await fetchAllPages(list, { status: 'ACTIVE' });

    expect(items).toEqual(['item-0', 'item-1', 'item-2']);
    expect(list).toHaveBeenCalledTimes(3);
    expect(list.mock.calls[2][0]).toEqual({ status: 'ACTIVE', page: 2, size: 100 });
  });

  it('makes one request when the list is empty', async () => {
    const list = vi.fn().mockResolvedValue({
      content: [],
      page: { size: 100, number: 0, totalElements: 0, totalPages: 0 },
    });
    expect(await fetchAllPages(list, {})).toEqual([]);
    expect(list).toHaveBeenCalledTimes(1);
  });
});
