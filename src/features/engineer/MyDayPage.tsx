import React from 'react';
import { Link } from 'react-router';
import { useAuth } from '@/context/auth';
import {
  ACTIVITY_LABELS,
  ENGINEER_WORKLOAD,
  hrs,
  INITIAL_RESPONSIBILITIES,
  INITIAL_TASKS,
  INITIAL_TODAY_ENTRIES,
  RECENT_DAILY_LOGS,
  TODAY,
  UPCOMING_CLASSES,
} from '@/data/engineerMockData';
import { SampleDataBanner } from '@/components/shared/SampleDataBanner';
import { WorkloadBar, WorkloadFlag, WorkloadLegend } from '@/components/shared/WorkloadBar';
import { TaskStatusSelect } from '@/components/shared/TaskStatusSelect';
import { Button } from '@/components/ui/Button';

export const MyDayPage: React.FC = () => {
  const { currentUser } = useAuth();
  if (!currentUser) return null;

  const totalMin = INITIAL_TODAY_ENTRIES.reduce((sum, e) => sum + e.min, 0);
  const openTasks = INITIAL_TASKS.filter((t) => t.status !== 'DONE');
  const pendingResps = INITIAL_RESPONSIBILITIES.filter((r) => r.status === 'Active' && !r.ack);
  const totalPlanned =
    ENGINEER_WORKLOAD.classesHours +
    ENGINEER_WORKLOAD.projectsHours +
    ENGINEER_WORKLOAD.responsibilitiesHours;

  return (
    <>
      <SampleDataBanner />

      <div className="head">
        <div>
          <h1>{hrs(totalMin)} logged today</h1>
          <p className="sub">
            Wed 9 Dec · {currentUser.designation.name} · {currentUser.scope.description}
          </p>
        </div>
        <Button variant="primary" disabled title="Disabled in sample mode">
          Close my day
        </Button>
      </div>

      {pendingResps.length > 0 && (
        <section className="panel mb" style={{ borderColor: 'var(--brand)' }}>
          <h2>New responsibility to acknowledge</h2>
          <ul className="list">
            {pendingResps.map((r) => (
              <li key={r.id} className="row" style={{ justifyContent: 'space-between' }}>
                <span>
                  <b>{r.title}</b> · {r.category} · {r.hoursPerWeek} h/week from {r.from}
                  <small className="note">
                    {r.desc} Assigned by {r.assignedBy}.
                  </small>
                </span>
                <Button size="small" variant="primary" disabled title="Disabled in sample mode">
                  Acknowledge
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="panel mb">
        <h2>Today&apos;s log</h2>
        <div className="scroll">
          <table className="stack">
            <thead>
              <tr>
                <th>Activity</th>
                <th>Linked to</th>
                <th className="num">Time</th>
                <th>Note</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {INITIAL_TODAY_ENTRIES.map((x) => (
                <tr key={x.id}>
                  <td data-label="Activity" className="nw">
                    {ACTIVITY_LABELS[x.type]}
                    {x.auto && (
                      <>
                        {' '}
                        <span className="badge dim">From timetable</span>
                      </>
                    )}
                  </td>
                  <td data-label="Linked to">{x.refName || '—'}</td>
                  <td data-label="Time" className="num">
                    {hrs(x.min)}
                  </td>
                  <td data-label="Note">{x.note}</td>
                  <td className="num">
                    <Button size="small" disabled title="Disabled in sample mode">
                      Remove
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form className="entry" onSubmit={(e) => e.preventDefault()}>
          <select aria-label="Activity type" disabled defaultValue="TASK">
            {Object.entries(ACTIVITY_LABELS).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
          <select aria-label="Time spent" disabled defaultValue={60}>
            {[30, 60, 90, 120, 180, 240].map((m) => (
              <option key={m} value={m}>
                {hrs(m)}
              </option>
            ))}
          </select>
          <select aria-label="Linked to" disabled defaultValue="">
            <option value="">Not linked</option>
          </select>
          <input disabled maxLength={160} placeholder="What did you do?" aria-label="Note" />
          <Button type="submit" disabled title="Disabled in sample mode">
            Add
          </Button>
        </form>
      </section>

      <div className="grid2">
        <section className="panel">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0 }}>
              Planned {totalPlanned} of {ENGINEER_WORKLOAD.capacityHours} h/week
            </h2>
            <WorkloadFlag />
          </div>
          <div style={{ marginTop: 12 }}>
            <WorkloadBar large />
          </div>
          <WorkloadLegend />
        </section>

        <section className="panel">
          <h2>Classes in the next 7 days</h2>
          <ul className="list">
            {UPCOMING_CLASSES.map((c, idx) => (
              <li key={idx} className="row" style={{ justifyContent: 'space-between' }}>
                <span>
                  <b className="nw">{c.day}</b> · {c.time}
                  <small>
                    {c.code} · {c.track} · {c.students} students
                  </small>
                </span>
                <span className="badge dim">{c.role}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="panel mb">
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
          <h2 style={{ margin: 0 }}>My open tasks</h2>
          <Link to="/tasks" className="linkbtn">
            View board →
          </Link>
        </div>
        <div className="scroll">
          <table className="stack">
            <thead>
              <tr>
                <th>Task</th>
                <th>Priority</th>
                <th>Due</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {openTasks.map((t) => (
                <tr key={t.id}>
                  <td data-label="Task">
                    <b>{t.title}</b>
                    <small>
                      {t.key} · {t.contextName} · from {t.assignedBy}
                      {t.note && t.status === 'BLOCKED' ? ` · ${t.note}` : ''}
                    </small>
                  </td>
                  <td data-label="Priority">{t.pri}</td>
                  <td data-label="Due">
                    {t.due < TODAY ? (
                      <span className="badge bad">Overdue · {t.due}</span>
                    ) : (
                      <span className="nw">{t.due}</span>
                    )}
                  </td>
                  <td data-label="Status">
                    <TaskStatusSelect status={t.status} title={t.title} disabled onChange={() => {}} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>My recent daily logs</h2>
        <ul className="list">
          {RECENT_DAILY_LOGS.map((lg) => (
            <li key={lg.date}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <b>{lg.date}</b>
                <span className="row">
                  <span className={`badge ${lg.status === 'Submitted' ? 'ok' : 'warn'}`}>
                    {lg.status === 'Submitted' ? `Closed ${lg.at}` : 'Auto-written 20:00'}
                  </span>
                  <span className="note nw">{hrs(lg.minutes)}</span>
                </span>
              </div>
              <small>{lg.summary}</small>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
};