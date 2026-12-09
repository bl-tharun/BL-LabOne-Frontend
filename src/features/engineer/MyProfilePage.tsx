import React, { useState } from 'react';
import { useAuth } from '@/context/auth';
import {
  ENGINEER_BATCHES,
  ENGINEER_PROFILE_META,
  ENGINEER_PROJECTS,
  ENGINEER_WORKLOAD,
  INITIAL_RESPONSIBILITIES,
  INITIAL_TASKS,
  RECENT_DAILY_LOGS,
  hrs,
} from '@/data/engineerMockData';
import { WorkloadBar, WorkloadFlag, WorkloadLegend } from '@/components/shared/WorkloadBar';
import { Button } from '@/components/ui/Button';

const initials = (name: string) =>
  name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

export const MyProfilePage: React.FC = () => {
  const { currentUser } = useAuth();
  const [resps, setResps] = useState(INITIAL_RESPONSIBILITIES);

  if (!currentUser) return null;

  const totalPlanned =
    ENGINEER_WORKLOAD.classesHours +
    ENGINEER_WORKLOAD.projectsHours +
    ENGINEER_WORKLOAD.responsibilitiesHours;
  const pct = Math.round((totalPlanned / ENGINEER_WORKLOAD.capacityHours) * 100);

  return (
    <>
      <div className="head">
        <div className="prof">
          <span className="avatar lg">{initials(currentUser.fullName)}</span>
          <div>
            <h1>{currentUser.fullName}</h1>
            <p className="sub">
              {currentUser.designation.name} · {ENGINEER_PROFILE_META.location} ·{' '}
              {currentUser.email}
            </p>
          </div>
        </div>
      </div>

      <div className="grid2">
        <section className="panel">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0 }}>
              Planned {totalPlanned} of {ENGINEER_WORKLOAD.capacityHours} h/week ({pct}%)
            </h2>
            <WorkloadFlag />
          </div>
          <div style={{ marginTop: 12 }}>
            <WorkloadBar large />
          </div>
          <WorkloadLegend />
          <div className="meta">
            <div>
              <span>Designation</span>
              {currentUser.designation.name}
            </div>
            <div>
              <span>Location</span>
              {ENGINEER_PROFILE_META.location}
            </div>
            <div>
              <span>Reports to</span>
              {ENGINEER_PROFILE_META.reportsTo}
            </div>
            <div>
              <span>Joined</span>
              {ENGINEER_PROFILE_META.joined}
            </div>
          </div>
        </section>

        <section className="panel">
          <h2>Skills</h2>
          {ENGINEER_PROFILE_META.skills.map((s) => (
            <div key={s.name} className="skill">
              <span>{s.name}</span>
              <span className="lvl" role="img" aria-label={`level ${s.level} of 5`}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <i key={i} className={i <= s.level ? 'on' : undefined} />
                ))}
              </span>
            </div>
          ))}
          <p className="note">Self-rated from 1 to 5, verified by the reporting manager.</p>
        </section>
      </div>

      <section className="panel mb">
        <h2>Batches handled</h2>
        <div className="scroll">
          <table className="stack">
            <thead>
              <tr>
                <th>Batch</th>
                <th>Role</th>
                <th>Schedule</th>
                <th className="num">Students</th>
                <th className="num">Attendance</th>
                <th className="num">Avg score</th>
              </tr>
            </thead>
            <tbody>
              {ENGINEER_BATCHES.map((b) => (
                <tr key={b.id}>
                  <td data-label="Batch">
                    <b>{b.code}</b>
                    <small>
                      Sem {b.sem} · {b.track}
                    </small>
                  </td>
                  <td data-label="Role">
                    {b.role}
                    <small>{b.hoursPerWeek} h/week</small>
                  </td>
                  <td data-label="Schedule" className="nw">
                    {b.schedule}
                  </td>
                  <td data-label="Students" className="num">
                    {b.students}
                  </td>
                  <td data-label="Attendance" className="num">
                    {b.att}%
                  </td>
                  <td data-label="Avg score" className="num">
                    {b.avg} / 5
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel mb">
        <h2>Projects</h2>
        <div className="scroll">
          <table className="stack">
            <thead>
              <tr>
                <th>Project</th>
                <th>Project lead</th>
                <th>Role</th>
                <th className="num">Hours/week</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {ENGINEER_PROJECTS.map((p) => (
                <tr key={p.id}>
                  <td data-label="Project">
                    <b>{p.name}</b>
                    <small>
                      {p.type} · {p.start} to {p.end}
                    </small>
                  </td>
                  <td data-label="Project lead">{p.leadName}</td>
                  <td data-label="Role">{p.role}</td>
                  <td data-label="Hours/week" className="num">
                    {p.hoursPerWeek}
                  </td>
                  <td data-label="Status">
                    <span className={`badge ${p.status === 'Active' ? 'ok' : 'dim'}`}>
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel mb">
        <h2>Responsibilities</h2>
        <div className="scroll">
          <table className="stack">
            <thead>
              <tr>
                <th>Responsibility</th>
                <th>Category</th>
                <th className="num">Hours/week</th>
                <th>Since</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {resps.map((r) => (
                <tr key={r.id}>
                  <td data-label="Responsibility">
                    <b>{r.title}</b>
                    <small>
                      {r.desc} Assigned by {r.assignedBy}.
                    </small>
                  </td>
                  <td data-label="Category">{r.category}</td>
                  <td data-label="Hours/week" className="num">
                    {r.hoursPerWeek}
                  </td>
                  <td data-label="Since" className="nw">
                    {r.from}
                  </td>
                  <td data-label="Status">
                    <span className={`badge ${r.ack ? 'ok' : 'warn'}`}>
                      {r.ack ? 'Active' : 'Awaiting acknowledgement'}
                    </span>
                  </td>
                  <td className="num">
                    {!r.ack && (
                      <Button
                        size="small"
                        variant="primary"
                        onClick={() =>
                          setResps((prev) =>
                            prev.map((x) => (x.id === r.id ? { ...x, ack: true } : x))
                          )
                        }
                      >
                        Acknowledge
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid2">
        <section className="panel">
          <h2>Tasks ({INITIAL_TASKS.length})</h2>
          <ul className="list">
            {INITIAL_TASKS.map((t) => (
              <li key={t.id} className="row" style={{ justifyContent: 'space-between' }}>
                <span>
                  <b>{t.title}</b>
                  <small>
                    {t.key} · {t.contextName}
                  </small>
                </span>
                <span className="badge dim">{t.status}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel">
          <h2>Recent daily logs</h2>
          <ul className="list">
            {RECENT_DAILY_LOGS.map((lg) => (
              <li key={lg.date}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <b>{lg.date}</b>
                  <span className="note nw">{hrs(lg.minutes)}</span>
                </div>
                <small>{lg.summary}</small>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
};