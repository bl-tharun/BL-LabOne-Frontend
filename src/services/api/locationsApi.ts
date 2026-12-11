import type { PageQueryParams } from '@/types/api';
import type { LocationRequest, LocationResponse } from '@/types/org';
import { createCrudService } from './crudService';
import { ENDPOINTS } from './endpoints';

export const locationsApi = createCrudService<LocationResponse, LocationRequest, PageQueryParams>(
  ENDPOINTS.LOCATIONS.BASE
);
