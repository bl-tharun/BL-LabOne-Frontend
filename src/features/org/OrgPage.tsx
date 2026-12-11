import React, { useMemo } from 'react';
import { Link } from 'react-router';
import { useAuth } from '@/context/auth';
import { useOrgLookups } from '@/features/people/hooks/useOrgLookups';
import type { DesignationResponse, LocationResponse } from '@/types/org';
import type { AppUserResponse } from '@/types/people';
import { getInitials } from '@/utils/formatters';

interface OrgNodeProps {
  user: AppUserResponse;
  currentUserId: string;
  childrenByManager: Map<string, AppUserResponse[]>;
  designationMap: Map<string, DesignationResponse>;
  locationMap: Map<string, LocationResponse>;
  ancestors: Set<string>;
}

const OrgTreeNode: React.FC<OrgNodeProps> = ({
  user,
  currentUserId,
  childrenByManager,
  designationMap,
  locationMap,
  ancestors,
}) => {
  if (ancestors.has(user.id)) return null;
  const nextAncestors = new Set(ancestors);
  nextAncestors.add(user.id);

  const kids = childrenByManager.get(user.id) ?? [];
  const des = designationMap.get(user.designationCode);
  const loc = user.locationId ? locationMap.get(user.locationId) : undefined;

  const card = (
    <span className={`onode${user.id === currentUserId ? ' me' : ''}`}>
      <span className="avatar" aria-hidden="true">
        {getInitials(user.fullName)}
      </span>
      <span>
        <b>{user.fullName}</b>
        <small>
          {des?.name ?? user.designationCode} · {loc?.name ?? 'All locations'}
        </small>
      </span>
      {kids.length > 0 && <span className="badge dim">{kids.length}</span>}
    </span>
  );

  return (
    <li>
      {kids.length > 0 ? (
        <details open>
          <summary>{card}</summary>
          <ul>
            {kids.map((child) => (
              <OrgTreeNode
                key={child.id}
                user={child}
                currentUserId={currentUserId}
                childrenByManager={childrenByManager}
                designationMap={designationMap}
                locationMap={locationMap}
                ancestors={nextAncestors}
              />
            ))}
          </ul>
        </details>
      ) : (
        <Link to={`/engineers/${user.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
          {card}
        </Link>
      )}
    </li>
  );
};

export const OrgPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { allUsers, designations, designationMap, locationMap } = useOrgLookups();

  const activeUsers = useMemo(
    () => allUsers.filter((u) => u.status === 'ACTIVE'),
    [allUsers]
  );

  const { roots, childrenByManager } = useMemo(() => {
    const activeIds = new Set(activeUsers.map((u) => u.id));
    const map = new Map<string, AppUserResponse[]>();
    const rootList: AppUserResponse[] = [];

    const sortByRankDesc = (a: AppUserResponse, b: AppUserResponse) => {
      const rankDiff =
        (designationMap.get(b.designationCode)?.rank ?? 0) -
        (designationMap.get(a.designationCode)?.rank ?? 0);
      return rankDiff !== 0 ? rankDiff : a.fullName.localeCompare(b.fullName);
    };

    for (const u of activeUsers) {
      if (!u.managerId || !activeIds.has(u.managerId) || u.managerId === u.id) {
        rootList.push(u);
      } else {
        const list = map.get(u.managerId) ?? [];
        list.push(u);
        map.set(u.managerId, list);
      }
    }

    rootList.sort(sortByRankDesc);
    for (const list of map.values()) {
      list.sort(sortByRankDesc);
    }

    return { roots: rootList, childrenByManager: map };
  }, [activeUsers, designationMap]);

  if (!currentUser) return null;

  return (
    <>
      <div className="head">
        <div>
          <h1>Organisation</h1>
          <p className="sub">
            Reporting lines set who sees whom by default. They don&apos;t limit assignments: the
            CEO and CTO can assign work to anyone from CoE Lab Head down, and lab leaders to anyone
            in their lab.
          </p>
        </div>
      </div>

      <section className="panel mb">
        {roots.length > 0 ? (
          <div className="scroll">
            <ul className="org">
              {roots.map((root) => (
                <OrgTreeNode
                  key={root.id}
                  user={root}
                  currentUserId={currentUser.id}
                  childrenByManager={childrenByManager}
                  designationMap={designationMap}
                  locationMap={locationMap}
                  ancestors={new Set()}
                />
              ))}
            </ul>
          </div>
        ) : (
          <p className="note" style={{ margin: 0 }}>
            Loading organisation chart…
          </p>
        )}
      </section>

      <section className="panel">
        <h2>What each designation sees and does</h2>
        <div className="scroll">
          <table className="stack">
            <thead>
              <tr>
                <th>Designation</th>
                <th className="num">Rank</th>
                <th>Home view</th>
                <th>Scope</th>
                <th>Logs time</th>
                <th className="num">People</th>
              </tr>
            </thead>
            <tbody>
              {designations.map((des) => {
                const count = activeUsers.filter((u) => u.designationCode === des.code).length;
                return (
                  <tr key={des.code}>
                    <td data-label="Designation">
                      <b>{des.name}</b>
                      <small>{des.code}</small>
                    </td>
                    <td data-label="Rank" className="num">
                      {des.rank}
                    </td>
                    <td data-label="Home view">{des.homeView}</td>
                    <td data-label="Scope">{des.scopeLevel}</td>
                    <td data-label="Logs time">{des.logsTime ? 'Yes' : 'No'}</td>
                    <td data-label="People" className="num">
                      {count || '—'}
                    </td>
                  </tr>
                );
              })}
              {designations.length === 0 && (
                <tr>
                  <td colSpan={6} className="empty">
                    Loading designations…
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
};
