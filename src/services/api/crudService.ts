import type { PagedResponse, PageQueryParams } from '@/types/api';
import { apiClient } from './client';
import { cleanQueryParams } from './queryParams';

export interface CrudService<TItem, TPayload, TQuery extends PageQueryParams = PageQueryParams> {
  list: (params?: TQuery, signal?: AbortSignal) => Promise<PagedResponse<TItem>>;
  getById: (id: string, signal?: AbortSignal) => Promise<TItem>;
  create: (payload: TPayload) => Promise<TItem>;
  update: (id: string, payload: TPayload) => Promise<TItem>;
  remove: (id: string) => Promise<void>;
}

/** Shared CRUD client for paged Spring Data REST-style endpoints. */
export function createCrudService<
  TItem,
  TPayload,
  TQuery extends PageQueryParams = PageQueryParams,
>(basePath: string): CrudService<TItem, TPayload, TQuery> {
  const itemPath = (id: string) => `${basePath}/${encodeURIComponent(id)}`;

  return {
    async list(params?: TQuery, signal?: AbortSignal): Promise<PagedResponse<TItem>> {
      const { data } = await apiClient.get<PagedResponse<TItem>>(basePath, {
        params: cleanQueryParams(params),
        signal,
      });
      return data;
    },

    async getById(id: string, signal?: AbortSignal): Promise<TItem> {
      const { data } = await apiClient.get<TItem>(itemPath(id), { signal });
      return data;
    },

    async create(payload: TPayload): Promise<TItem> {
      const { data } = await apiClient.post<TItem>(basePath, payload);
      return data;
    },

    async update(id: string, payload: TPayload): Promise<TItem> {
      const { data } = await apiClient.put<TItem>(itemPath(id), payload);
      return data;
    },

    async remove(id: string): Promise<void> {
      await apiClient.delete(itemPath(id));
    },
  };
}
