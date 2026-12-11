import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../client';
import { coeLabsApi } from '../coeLabsApi';
import { designationsApi } from '../designationsApi';
import { locationsApi } from '../locationsApi';
import { usersApi } from '../usersApi';

const emptyPage = {
  content: [],
  page: { size: 25, number: 0, totalElements: 0, totalPages: 0 },
};

describe('org and people API services', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('calls /locations endpoints and strips blank query params', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: emptyPage });
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { id: 'l1' } });
    const put = vi.spyOn(apiClient, 'put').mockResolvedValue({ data: { id: 'l1' } });
    const del = vi.spyOn(apiClient, 'delete').mockResolvedValue({});

    await locationsApi.list({ page: 0, size: 25, sort: 'name,asc', q: '  blr  ' });
    expect(get).toHaveBeenCalledWith('/locations', {
      params: { page: 0, size: 25, sort: 'name,asc', q: 'blr' },
      signal: undefined,
    });

    await locationsApi.list({ page: 0, size: 25, q: '   ' });
    expect(get).toHaveBeenCalledWith('/locations', {
      params: { page: 0, size: 25 },
      signal: undefined,
    });

    await locationsApi.getById('loc/1');
    expect(get).toHaveBeenCalledWith('/locations/loc%2F1', { signal: undefined });

    await locationsApi.create({ code: 'BLR', name: 'Bangalore', kind: 'Head office' });
    expect(post).toHaveBeenCalledWith('/locations', {
      code: 'BLR',
      name: 'Bangalore',
      kind: 'Head office',
    });

    await locationsApi.update('l1', { code: 'BLR', name: 'Bengaluru' });
    expect(put).toHaveBeenCalledWith('/locations/l1', { code: 'BLR', name: 'Bengaluru' });

    await locationsApi.remove('l1');
    expect(del).toHaveBeenCalledWith('/locations/l1');
  });

  it('calls /coe-labs CRUD endpoints', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: emptyPage });
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { id: 'c1' } });
    const put = vi.spyOn(apiClient, 'put').mockResolvedValue({ data: { id: 'c1' } });
    const del = vi.spyOn(apiClient, 'delete').mockResolvedValue({});

    await coeLabsApi.list({ page: 1, size: 10, q: 'srm' });
    expect(get).toHaveBeenCalledWith('/coe-labs', {
      params: { page: 1, size: 10, q: 'srm' },
      signal: undefined,
    });

    await coeLabsApi.getById('c1');
    expect(get).toHaveBeenCalledWith('/coe-labs/c1', { signal: undefined });

    await coeLabsApi.create({
      code: 'SRM-COE',
      name: 'SRM CoE',
      university: 'SRMIST',
      locationId: 'l1',
      headUserId: 'u1',
    });
    expect(post).toHaveBeenCalledWith('/coe-labs', {
      code: 'SRM-COE',
      name: 'SRM CoE',
      university: 'SRMIST',
      locationId: 'l1',
      headUserId: 'u1',
    });

    await coeLabsApi.update('c1', {
      code: 'SRM-COE',
      name: 'SRM-CoE',
      university: 'SRMIST',
      locationId: 'l1',
    });
    expect(put).toHaveBeenCalledWith('/coe-labs/c1', {
      code: 'SRM-COE',
      name: 'SRM-CoE',
      university: 'SRMIST',
      locationId: 'l1',
    });

    await coeLabsApi.remove('c1');
    expect(del).toHaveBeenCalledWith('/coe-labs/c1');
  });

  it('calls /designations endpoints', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: emptyPage });

    await designationsApi.list({ page: 0, size: 25, sort: 'rank,desc' });
    expect(get).toHaveBeenCalledWith('/designations', {
      params: { page: 0, size: 25, sort: 'rank,desc' },
      signal: undefined,
    });

    await designationsApi.getByCode('COE_HEAD');
    expect(get).toHaveBeenCalledWith('/designations/COE_HEAD', { signal: undefined });
  });

  it('calls /users endpoints including filters, skills, and status', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: emptyPage });
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { id: 'u1' } });
    const put = vi.spyOn(apiClient, 'put').mockResolvedValue({ data: { id: 'u1' } });
    const patch = vi.spyOn(apiClient, 'patch').mockResolvedValue({ data: { id: 'u1' } });
    const del = vi.spyOn(apiClient, 'delete').mockResolvedValue({});

    await usersApi.list({
      page: 0,
      size: 25,
      sort: 'fullName,asc',
      q: 'anbarasu',
      locationId: 'l1',
      coeLabId: 'c1',
      designationCode: 'SE',
      status: 'ACTIVE',
      skill: 'Java',
    });
    expect(get).toHaveBeenCalledWith('/users', {
      params: {
        page: 0,
        size: 25,
        sort: 'fullName,asc',
        q: 'anbarasu',
        locationId: 'l1',
        coeLabId: 'c1',
        designationCode: 'SE',
        status: 'ACTIVE',
        skill: 'Java',
      },
      signal: undefined,
    });

    await usersApi.getById('u1');
    expect(get).toHaveBeenCalledWith('/users/u1', { signal: undefined });

    await usersApi.create({
      email: 'new@bl.test',
      fullName: 'New Engineer',
      designationCode: 'SE',
      capacityHours: 40,
    });
    expect(post).toHaveBeenCalledWith('/users', {
      email: 'new@bl.test',
      fullName: 'New Engineer',
      designationCode: 'SE',
      capacityHours: 40,
    });

    await usersApi.update('u1', {
      email: 'new@bl.test',
      fullName: 'Updated Engineer',
      designationCode: 'SSE',
    });
    expect(put).toHaveBeenCalledWith('/users/u1', {
      email: 'new@bl.test',
      fullName: 'Updated Engineer',
      designationCode: 'SSE',
    });

    await usersApi.updateSkills('u1', [{ skillName: 'Java', level: 4 }]);
    expect(put).toHaveBeenCalledWith('/users/u1/skills', [{ skillName: 'Java', level: 4 }]);

    await usersApi.updateStatus('u1', { status: 'INACTIVE' });
    expect(patch).toHaveBeenCalledWith('/users/u1/status', { status: 'INACTIVE' });

    await usersApi.remove('u1');
    expect(del).toHaveBeenCalledWith('/users/u1');
  });
});
