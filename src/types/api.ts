export interface PageMetadata {
  size: number;
  number: number;
  totalElements: number;
  totalPages: number;
}

export interface PagedResponse<T> {
  content: T[];
  page: PageMetadata;
}

export interface PageQueryParams {
  page?: number;
  size?: number;
  sort?: string;
  q?: string;
}

export interface FieldError {
  field: string;
  message: string;
}

export interface ApiError {
  status: number;
  message: string;
  title?: string;
  detail?: string;
  fieldErrors?: FieldError[];
}
