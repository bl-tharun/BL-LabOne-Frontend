import type { PageQueryParams } from '@/types/api';
import type { CoeLabRequest, CoeLabResponse } from '@/types/org';
import { createCrudService } from './crudService';
import { ENDPOINTS } from './endpoints';

export const coeLabsApi = createCrudService<CoeLabResponse, CoeLabRequest, PageQueryParams>(
  ENDPOINTS.COE_LABS.BASE
);
