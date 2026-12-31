import { useCallback, useEffect, useMemo, useState } from 'react';
import { coeLabsApi } from '@/services/api/coeLabsApi';
import { designationsApi } from '@/services/api/designationsApi';
import { fetchAllPages } from '@/services/api/fetchAllPages';
import { locationsApi } from '@/services/api/locationsApi';
import { usersApi } from '@/services/api/usersApi';
import type { CoeLabResponse, DesignationResponse, LocationResponse } from '@/types/org';
import type { AppUserResponse } from '@/types/people';

export interface OrgLookups {
  locations: LocationResponse[];
  coeLabs: CoeLabResponse[];
  designations: DesignationResponse[];
  allUsers: AppUserResponse[];
  usersStatus: 'loading' | 'ready' | 'error';
  locationMap: Map<string, LocationResponse>;
  coeLabMap: Map<string, CoeLabResponse>;
  designationMap: Map<string, DesignationResponse>;
  userMap: Map<string, AppUserResponse>;
  reloadLookups: () => void;
}

export function useOrgLookups(): OrgLookups {
  const [locations, setLocations] = useState<LocationResponse[]>([]);
  const [coeLabs, setCoeLabs] = useState<CoeLabResponse[]>([]);
  const [designations, setDesignations] = useState<DesignationResponse[]>([]);
  const [allUsers, setAllUsers] = useState<AppUserResponse[]>([]);
  const [usersStatus, setUsersStatus] = useState<OrgLookups['usersStatus']>('loading');
  const [seq, setSeq] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      locationsApi.list({ size: 100, sort: 'name,asc' }, controller.signal).catch(() => null),
      coeLabsApi.list({ size: 100, sort: 'name,asc' }, controller.signal).catch(() => null),
      designationsApi.list({ size: 50, sort: 'rank,desc' }, controller.signal).catch(() => null),
      fetchAllPages(usersApi.list, { sort: 'fullName,asc' }, controller.signal).catch(() => null),
    ]).then(([locRes, labRes, desRes, usrRes]) => {
      if (controller.signal.aborted) return;
      if (locRes) setLocations(locRes.content);
      if (labRes) setCoeLabs(labRes.content);
      if (desRes) setDesignations(desRes.content);
      if (usrRes) setAllUsers(usrRes);
      setUsersStatus(usrRes ? 'ready' : 'error');
    });
    return () => controller.abort();
  }, [seq]);

  const reloadLookups = useCallback(() => setSeq((n) => n + 1), []);

  const locationMap = useMemo(() => new Map(locations.map((l) => [l.id, l])), [locations]);
  const coeLabMap = useMemo(() => new Map(coeLabs.map((c) => [c.id, c])), [coeLabs]);
  const designationMap = useMemo(() => new Map(designations.map((d) => [d.code, d])), [designations]);
  const userMap = useMemo(() => new Map(allUsers.map((u) => [u.id, u])), [allUsers]);

  return {
    locations,
    coeLabs,
    designations,
    allUsers,
    usersStatus,
    locationMap,
    coeLabMap,
    designationMap,
    userMap,
    reloadLookups,
  };
}
