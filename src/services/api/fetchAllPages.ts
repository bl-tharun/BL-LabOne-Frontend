import type { PagedResponse, PageQueryParams } from '@/types/api';

// The backend caps a page at 100 (spring.data.web.pageable.max-page-size) and silently trims larger sizes.
const MAX_PAGE_SIZE = 100;

/** Loads every page of a paged list, for lookups that must see all records. */
export async function fetchAllPages<TItem, TQuery extends PageQueryParams>(
  list: (params?: TQuery, signal?: AbortSignal) => Promise<PagedResponse<TItem>>,
  params: TQuery,
  signal?: AbortSignal
): Promise<TItem[]> {
  const items: TItem[] = [];
  for (let page = 0; ; page += 1) {
    const res = await list({ ...params, page, size: MAX_PAGE_SIZE }, signal);
    items.push(...res.content);
    if (page + 1 >= res.page.totalPages) return items;
  }
}
