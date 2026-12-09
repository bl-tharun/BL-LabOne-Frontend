import React, { useState } from 'react';
import { INITIAL_TASKS, TASK_STATUS_LABELS, TODAY } from '@/data/engineerMockData';
import type { EngineerTask, TaskStatus } from '@/types/engineer';
import { TaskStatusSelect } from '@/components/shared/TaskStatusSelect';
import { Icon } from '@/components/ui/Icon';

const ALL_STATUSES: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'IN_REVIEW', 'DONE'];

export const MyTasksPage: React.FC = () => {
  const [tasks, setTasks] = useState<EngineerTask[]>(INITIAL_TASKS);
  const [query, setQuery] = useState('');
  const [hideDone, setHideDone] = useState(false);

  const q = query.trim().toLowerCase();
  const filtered = tasks.filter(
    (t) =>
      !q ||
      [t.title, t.key, t.contextName, t.assignedBy].join(' ').toLowerCase().includes(q)
  );

  const cols = ALL_STATUSES.filter((s) => !(hideDone && s === 'DONE'));

  const handleStatusChange = (id: string, nextStatus: TaskStatus) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status: nextStatus } : t)));
  };

  return (
    <>
      <div className="head">
        <div>
          <h1>My tasks</h1>
          <p className="sub">
            {tasks.filter((t) => t.status !== 'DONE').length} open ·{' '}
            {tasks.filter((t) => t.status !== 'DONE' && t.due < TODAY).length} overdue
          </p>
        </div>
      </div>

      <div className="row mb">
        <div className="tsw">
          <Icon name="search" />
          <input
            type="search"
            placeholder="Search task, key or project"
            aria-label="Search tasks"
            style={{ width: 300 }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <label className="chip">
          <input
            type="checkbox"
            checked={hideDone}
            onChange={(e) => setHideDone(e.target.checked)}
          />
          Hide done
        </label>
      </div>

      <div
        className="board"
        style={{ gridTemplateColumns: `repeat(${cols.length}, minmax(240px, 1fr))` }}
      >
        {cols.map((status) => {
          const colTasks = filtered.filter((t) => t.status === status);
          return (
            <section key={status} className="col" aria-label={TASK_STATUS_LABELS[status]}>
              <h3>
                <span className={`dot s-${status}`} />
                {TASK_STATUS_LABELS[status]}
                <span className="note">{colTasks.length}</span>
              </h3>
              {colTasks.length > 0 ? (
                colTasks.map((t) => {
                  const isLate = t.status !== 'DONE' && t.due < TODAY;
                  return (
                    <article key={t.id} className={`card${isLate ? ' over' : ''}`}>
                      <span className="tkey">{t.key}</span>
                      <b>{t.title}</b>
                      <small>{t.contextName}</small>
                      <small>
                        {t.pri} ·{' '}
                        {isLate ? (
                          <span style={{ color: 'var(--bad)' }}>overdue {t.due}</span>
                        ) : (
                          `due ${t.due}`
                        )}
                      </small>
                      <small>From {t.assignedBy}</small>
                      {t.note && t.status === 'BLOCKED' && (
                        <small style={{ color: 'var(--bad)' }}>{t.note}</small>
                      )}
                      <div>
                        <TaskStatusSelect
                          status={t.status}
                          title={t.title}
                          onChange={(s) => handleStatusChange(t.id, s)}
                        />
                      </div>
                    </article>
                  );
                })
              ) : (
                <p className="note" style={{ padding: '0 4px' }}>
                  None
                </p>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
};