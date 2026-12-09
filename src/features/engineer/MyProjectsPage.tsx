import React, { useState } from 'react';
import { ENGINEER_PROJECTS } from '@/data/engineerMockData';
import { SampleDataBanner } from '@/components/shared/SampleDataBanner';
import { Icon } from '@/components/ui/Icon';

export const MyProjectsPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const filtered = ENGINEER_PROJECTS.filter(
    (p) => !q || [p.name, p.type, p.role, p.leadName, p.desc].join(' ').toLowerCase().includes(q)
  );

  return (
    <>
      <SampleDataBanner />

      <div className="head">
        <div>
          <h1>My projects</h1>
          <p className="sub">
            {ENGINEER_PROJECTS.length} project{ENGINEER_PROJECTS.length === 1 ? '' : 's'} you are
            allocated to.
          </p>
        </div>
      </div>

      <div className="row mb">
        <div className="tsw">
          <Icon name="search" />
          <input
            type="search"
            placeholder="Search project, role or lead"
            aria-label="Search projects"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <section className="panel">
        <div className="scroll">
          <table className="stack">
            <thead>
              <tr>
                <th>Project</th>
                <th>Project lead</th>
                <th>Role</th>
                <th className="num">Hours/week</th>
                <th>Dates</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td data-label="Project">
                    <b>{p.name}</b>
                    <small>
                      {p.type} · {p.desc}
                    </small>
                  </td>
                  <td data-label="Project lead">{p.leadName}</td>
                  <td data-label="Role">{p.role}</td>
                  <td data-label="Hours/week" className="num">
                    {p.hoursPerWeek}
                  </td>
                  <td data-label="Dates" className="nw">
                    {p.start} to {p.end}
                  </td>
                  <td data-label="Status">
                    <span className={`badge ${p.status === 'Active' ? 'ok' : 'dim'}`}>
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="empty">
                    No projects match your search.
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