import React, { useEffect, useMemo, useState } from 'react';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { Button, IconButton } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { TruncatedText } from '@/components/ui/TruncatedText';
import { useAuth } from '@/context/auth';
import { useToast } from '@/context/toast';
import { useApiResource } from '@/hooks/useApiResource';
import { projectsApi } from '@/services/api/projectsApi';
import { timesheetsApi } from '@/services/api/timesheetsApi';
import type { ProjectResponse } from '@/types/projects';
import type {
  TimesheetActivityType,
  TimesheetDayResponse,
  TimesheetDayStatus,
  TimesheetEntryResponse,
  TimesheetWeekResponse,
} from '@/types/timesheets';
import { formatShortDate } from '@/utils/formatters';
import { mapProblemErrorsToFields } from '@/utils/problemErrors';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MINUTE_OPTIONS = [30, 60, 90, 120, 150, 180, 210, 240, 300, 360, 420, 480];

const ACTIVITY_LABELS: Record<TimesheetActivityType, string> = {
  TASK: 'Project work',
  CLASS: 'Class',
  MENTOR: 'Doubt clearing',
  EVAL: 'Evaluation',
  MEET: 'Meeting',
  INTERVIEW: 'Interview',
  LEARN: 'Learning',
  OTHER: 'Other',
};

const ACTIVITY_OPTIONS = Object.keys(ACTIVITY_LABELS) as TimesheetActivityType[];

const STATUS_BADGE: Record<TimesheetDayStatus, { label: string; cls: string }> = {
  DRAFT: { label: 'Draft', cls: 'dim' },
  SUBMITTED: { label: 'Awaiting approval', cls: 'info' },
  APPROVED: { label: 'Approved', cls: 'ok' },
  RETURNED: { label: 'Returned', cls: 'bad' },
  AUTO_WRITTEN: { label: 'Auto-written', cls: 'warn' },
};

const STATUS_DOT_CLASS: Record<TimesheetDayStatus, string> = {
  DRAFT: 's-ts-Draft',
  SUBMITTED: 's-ts-Submitted',
  APPROVED: 's-ts-Approved',
  RETURNED: 's-ts-Rejected',
  AUTO_WRITTEN: 's-ts-Auto-written',
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function getMondayOf(isoDate: string): string {
  const dt = new Date(`${isoDate}T00:00:00Z`);
  const day = dt.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  dt.setUTCDate(dt.getUTCDate() + diff);
  return dt.toISOString().slice(0, 10);
}

function addDays(isoDate: string, days: number): string {
  const dt = new Date(`${isoDate}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function dayLabel(isoDate: string): string {
  const dt = new Date(`${isoDate}T00:00:00Z`);
  return `${DAY_NAMES[dt.getUTCDay()]} ${formatShortDate(isoDate)}`;
}

function fmtHours(minutes: number): string {
  return `${Number((minutes / 60).toFixed(1))} h`;
}

type EntryField = 'activityType' | 'projectId' | 'minutes' | 'workStatus' | 'description';

export const MyTimesheetPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const today = useMemo(() => todayIso(), []);
  const currentWeekStart = useMemo(() => getMondayOf(today), [today]);

  const [weekStart, setWeekStart] = useState(currentWeekStart);
  const [selectedDate, setSelectedDate] = useState(today);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);

  const {
    data: weekData,
    error: loadError,
    isLoading,
    reload,
  } = useApiResource<TimesheetWeekResponse>(`timesheets:me:${weekStart}`, (signal) =>
    timesheetsApi.getMyWeek(weekStart, signal)
  );

  useEffect(() => {
    const controller = new AbortController();
    projectsApi
      .list({ size: 100, sort: 'name,asc' }, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) setProjects(res.content);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  const days = useMemo(() => weekData?.days ?? [], [weekData?.days]);
  const selectedDay: TimesheetDayResponse | undefined = useMemo(() => {
    if (!days.length) return undefined;
    return (
      days.find((d) => d.workDate === selectedDate) ??
      days.find((d) => d.workDate === today) ??
      days[0]
    );
  }, [days, selectedDate, today]);

  const [editingEntry, setEditingEntry] = useState<TimesheetEntryResponse | null>(null);
  const [activityType, setActivityType] = useState<string>('TASK');
  const [projectId, setProjectId] = useState<string>('');
  const [minutes, setMinutes] = useState<number>(120);
  const [workStatus, setWorkStatus] = useState<string>('In progress');
  const [description, setDescription] = useState<string>('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<EntryField, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSavingEntry, setIsSavingEntry] = useState(false);

  const [deletingEntry, setDeletingEntry] = useState<TimesheetEntryResponse | null>(null);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [blockers, setBlockers] = useState('');
  const [nextPlan, setNextPlan] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmittingDay, setIsSubmittingDay] = useState(false);

  const resetEntryForm = () => {
    setEditingEntry(null);
    setActivityType('TASK');
    setProjectId(projects[0]?.id ?? '');
    setMinutes(120);
    setWorkStatus('In progress');
    setDescription('');
    setFieldErrors({});
    setFormError(null);
  };

  const effectiveProjectId = projectId || projects[0]?.id || '';

  const weekBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    for (const d of days) {
      for (const e of d.entries) {
        const label =
          e.projectName ||
          ACTIVITY_LABELS[e.activityType as TimesheetActivityType] ||
          e.activityType;
        totals.set(label, (totals.get(label) ?? 0) + e.minutes);
      }
    }
    return [...totals.entries()].sort((a, b) => b[1] - a[1]);
  }, [days]);

  if (!currentUser) return null;

  const isEditable =
    selectedDay != null &&
    selectedDay.workDate <= today &&
    (selectedDay.status === 'DRAFT' || selectedDay.status === 'RETURNED');

  const handleSaveEntry = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedDay) return;

    const nextErrors: Partial<Record<EntryField, string>> = {};
    if (!description.trim() || description.trim().length < 3) {
      nextErrors.description = 'Enter at least 3 characters describing the work.';
    }
    if (activityType === 'TASK' && !effectiveProjectId) {
      nextErrors.projectId = 'Select a project for project work.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setIsSavingEntry(true);
    try {
      const payload = {
        activityType,
        projectId: activityType === 'TASK' ? effectiveProjectId || null : null,
        minutes,
        workStatus: activityType === 'TASK' ? workStatus || null : null,
        description: description.trim(),
      };
      if (editingEntry) {
        await timesheetsApi.updateEntry(editingEntry.id, payload);
        showToast('Entry updated.');
      } else {
        await timesheetsApi.addEntry(selectedDay.workDate, payload);
        showToast(`Added ${fmtHours(minutes)}.`);
      }
      resetEntryForm();
      reload();
    } catch (err) {
      const mapped = mapProblemErrorsToFields<EntryField>(err);
      setFieldErrors(mapped.fieldErrors);
      setFormError(mapped.formError);
    } finally {
      setIsSavingEntry(false);
    }
  };

  const handleSubmitDay = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedDay) return;
    setSubmitError(null);
    setIsSubmittingDay(true);
    try {
      await timesheetsApi.submitDay(selectedDay.workDate, {
        blockers: blockers.trim() || null,
        nextPlan: nextPlan.trim() || null,
      });
      setSubmitModalOpen(false);
      setBlockers('');
      setNextPlan('');
      reload();
      showToast('Timesheet submitted for approval.');
    } catch (err) {
      const mapped = mapProblemErrorsToFields(err);
      setSubmitError(mapped.formError || 'Could not submit timesheet.');
    } finally {
      setIsSubmittingDay(false);
    }
  };

  const totalWeekMinutes = weekData?.totalWeekMinutes ?? 0;
  const submittedCount = days.filter(
    (d) => d.status === 'SUBMITTED' || d.status === 'APPROVED'
  ).length;
  const pastDaysCount = days.filter((d) => d.workDate <= today).length;
  const dailyTarget = weekData?.dailyTargetMinutes ?? 480;

  return (
    <>
      <div className="head">
        <div>
          <h1>{fmtHours(totalWeekMinutes)} logged this week</h1>
          <p className="sub">
            Week of {formatShortDate(weekStart)} · {submittedCount} of {pastDaysCount} working days
            submitted
          </p>
        </div>
        <div className="row">
          <Button
            size="small"
            onClick={() => {
              const prev = addDays(weekStart, -7);
              setWeekStart(prev);
              setSelectedDate(prev);
              resetEntryForm();
            }}
          >
            ‹ Previous
          </Button>
          <Button
            size="small"
            onClick={() => {
              setWeekStart(currentWeekStart);
              setSelectedDate(today);
              resetEntryForm();
            }}
          >
            This week
          </Button>
          <Button
            size="small"
            disabled={addDays(weekStart, 7) > currentWeekStart}
            onClick={() => {
              const next = addDays(weekStart, 7);
              setWeekStart(next);
              setSelectedDate(next);
              resetEntryForm();
            }}
          >
            Next ›
          </Button>
        </div>
      </div>

      {loadError && (
        <p className="err mb" role="alert">
          {loadError.message}
        </p>
      )}

      {isLoading && !weekData ? (
        <section className="panel">
          <p className="note" style={{ margin: 0 }}>
            Loading timesheet…
          </p>
        </section>
      ) : (
        <>
          <div className="daychips mb" role="group" aria-label="Pick a day">
            {days.map((d) => {
              const isFuture = d.workDate > today;
              const isSelected = selectedDay?.workDate === d.workDate;
              const badge = STATUS_BADGE[d.status] ?? { label: d.status, cls: 'dim' };
              return (
                <button
                  key={d.workDate}
                  type="button"
                  className={`daychip${isSelected ? ' on' : ''}`}
                  disabled={isFuture}
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSelectedDate(d.workDate);
                    resetEntryForm();
                  }}
                >
                  <span className="dc-d">{dayLabel(d.workDate)}</span>
                  <b>{isFuture ? '—' : fmtHours(d.totalMinutes)}</b>
                  <span className={`dot ${STATUS_DOT_CLASS[d.status] ?? 's-ts-Draft'}`} />
                  <span className="dc-s">{isFuture ? '' : badge.label}</span>
                </button>
              );
            })}
          </div>

          {selectedDay && (
            <section className="panel mb">
              <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
                <h2 style={{ margin: 0 }}>{dayLabel(selectedDay.workDate)}</h2>
                <span className="row">
                  <span
                    className={`badge ${(STATUS_BADGE[selectedDay.status] ?? { cls: 'dim' }).cls}`}
                  >
                    {(STATUS_BADGE[selectedDay.status] ?? { label: selectedDay.status }).label}
                  </span>
                  <b>{fmtHours(selectedDay.totalMinutes)}</b>
                  <span className="note">of {fmtHours(dailyTarget)}</span>
                  {selectedDay.overTenHoursFlag && (
                    <span className="badge warn">Over 10 h</span>
                  )}
                </span>
              </div>

              {selectedDay.status === 'RETURNED' && selectedDay.reviewNote && (
                <p className="err" style={{ marginTop: 0 }}>
                  Returned: {selectedDay.reviewNote}. Fix the entries below and submit again.
                </p>
              )}

              {selectedDay.entries.length > 0 ? (
                <div className="scroll">
                  <table className="stack">
                    <thead>
                      <tr>
                        <th>Activity</th>
                        <th>Project</th>
                        <th>Task and description</th>
                        <th className="num">Hours</th>
                        <th>Work status</th>
                        {isEditable && <th />}
                      </tr>
                    </thead>
                    <tbody>
                      {selectedDay.entries.map((e) => (
                        <tr key={e.id} className={editingEntry?.id === e.id ? 'editing' : ''}>
                          <td className="nw">
                            {ACTIVITY_LABELS[e.activityType as TimesheetActivityType] ??
                              e.activityType}
                            {e.autoAdded && (
                              <>
                                {' '}
                                <span className="badge dim">Timetable</span>
                              </>
                            )}
                          </td>
                          <td>{e.projectName || '—'}</td>
                          <td>
                            <TruncatedText as="b" text={e.taskTitle || 'General work'} maxWidth={240} />
                            <TruncatedText as="small" text={e.description} maxWidth={280} />
                          </td>
                          <td className="num">{Number((e.minutes / 60).toFixed(1))}</td>
                          <td>
                            {e.workStatus ? (
                              <span
                                className={`badge ${
                                  e.workStatus === 'Completed'
                                    ? 'ok'
                                    : e.workStatus === 'Blocked'
                                      ? 'bad'
                                      : 'dim'
                                }`}
                              >
                                {e.workStatus}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          {isEditable && (
                            <td className="num nw">
                              {!e.autoAdded && (
                                <>
                                  <IconButton
                                    icon="edit"
                                    label="Edit entry"
                                    onClick={() => {
                                      setEditingEntry(e);
                                      setActivityType(e.activityType);
                                      setProjectId(e.projectId ?? '');
                                      setMinutes(e.minutes);
                                      setWorkStatus(e.workStatus ?? 'In progress');
                                      setDescription(e.description);
                                      setFieldErrors({});
                                      setFormError(null);
                                    }}
                                  />
                                  <IconButton
                                    icon="trash"
                                    label="Delete entry"
                                    onClick={() => setDeletingEntry(e)}
                                  />
                                </>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="note">No entries for this day yet.</p>
              )}

              {isEditable ? (
                <>
                  <form onSubmit={handleSaveEntry} className="tsform" noValidate>
                    <div className="tsf-h">
                      {editingEntry ? 'Edit entry' : 'Add an entry'}
                    </div>

                    <label className="f">
                      <span>Activity</span>
                      <select
                        name="activityType"
                        value={activityType}
                        onChange={(e) => setActivityType(e.target.value)}
                      >
                        {ACTIVITY_OPTIONS.map((k) => (
                          <option key={k} value={k}>
                            {ACTIVITY_LABELS[k]}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.activityType && (
                        <small className="bad-t">{fieldErrors.activityType}</small>
                      )}
                    </label>

                    {activityType === 'TASK' && (
                      <label className="f">
                        <span>Project</span>
                        <select
                          name="projectId"
                          value={effectiveProjectId}
                          onChange={(e) => setProjectId(e.target.value)}
                          required
                        >
                          {projects.length === 0 ? (
                            <option value="">No projects in scope</option>
                          ) : (
                            projects.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))
                          )}
                        </select>
                        {fieldErrors.projectId && (
                          <small className="bad-t">{fieldErrors.projectId}</small>
                        )}
                      </label>
                    )}

                    <label className="f">
                      <span>Hours</span>
                      <select
                        name="minutes"
                        value={minutes}
                        onChange={(e) => setMinutes(Number(e.target.value))}
                        required
                      >
                        {MINUTE_OPTIONS.map((m) => (
                          <option key={m} value={m}>
                            {fmtHours(m)}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.minutes && (
                        <small className="bad-t">{fieldErrors.minutes}</small>
                      )}
                    </label>

                    {activityType === 'TASK' && (
                      <label className="f">
                        <span>Work status</span>
                        <select
                          name="workStatus"
                          value={workStatus}
                          onChange={(e) => setWorkStatus(e.target.value)}
                        >
                          <option value="In progress">In progress</option>
                          <option value="Completed">Completed</option>
                          <option value="Blocked">Blocked</option>
                        </select>
                      </label>
                    )}

                    <label className="f wide">
                      <span>Work description</span>
                      <input
                        name="description"
                        maxLength={200}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="What did you work on?"
                        required
                      />
                      {fieldErrors.description && (
                        <small className="bad-t">{fieldErrors.description}</small>
                      )}
                    </label>

                    {formError && (
                      <p className="err wide" role="alert">
                        {formError}
                      </p>
                    )}

                    <div className="row wide">
                      <Button type="submit" variant="primary" disabled={isSavingEntry}>
                        {isSavingEntry
                          ? 'Saving…'
                          : editingEntry
                            ? 'Save changes'
                            : 'Add entry'}
                      </Button>
                      {editingEntry && (
                        <Button onClick={resetEntryForm} disabled={isSavingEntry}>
                          Cancel
                        </Button>
                      )}
                    </div>
                  </form>

                  <div
                    className="row"
                    style={{
                      justifyContent: 'space-between',
                      marginTop: 14,
                      paddingTop: 14,
                      borderTop: '1px solid var(--line)',
                    }}
                  >
                    <span className="note">
                      {selectedDay.belowTargetFlag
                        ? `${fmtHours(Math.max(0, dailyTarget - selectedDay.totalMinutes))} short of an 8-hour day. `
                        : ''}
                      Submitting sends this day for approval and locks it.
                    </span>
                    <Button
                      variant="primary"
                      disabled={selectedDay.entries.length === 0}
                      onClick={() => {
                        setBlockers(selectedDay.blockers ?? '');
                        setNextPlan(selectedDay.nextPlan ?? '');
                        setSubmitError(null);
                        setSubmitModalOpen(true);
                      }}
                    >
                      Submit {selectedDay.workDate === today ? "today's" : 'this'} timesheet
                    </Button>
                  </div>
                </>
              ) : (
                <div style={{ marginTop: 12 }}>
                  {selectedDay.submittedAt && (
                    <p className="note" style={{ marginBottom: 4 }}>
                      Submitted at {formatShortDate(selectedDay.submittedAt)}
                      {selectedDay.reviewedAt
                        ? ` · reviewed on ${formatShortDate(selectedDay.reviewedAt)}`
                        : ''}
                    </p>
                  )}
                  {selectedDay.summary && (
                    <div className="summary">
                      <p>{selectedDay.summary}</p>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          <section className="panel">
            <h2>This week by project and activity</h2>
            {weekBreakdown.length > 0 ? (
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Project or activity</th>
                      <th className="num">Hours</th>
                      <th>Share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {weekBreakdown.map(([label, mins]) => {
                      const pct = totalWeekMinutes
                        ? Math.round((mins / totalWeekMinutes) * 100)
                        : 0;
                      return (
                        <tr key={label}>
                          <td>{label}</td>
                          <td className="num">{Number((mins / 60).toFixed(1))}</td>
                          <td>
                            <div className="loadcell">
                              <div className="ubar">
                                <span style={{ width: `${Math.min(100, pct)}%` }} />
                              </div>
                              <span className="num">{pct}%</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="note" style={{ margin: 0 }}>
                Nothing logged this week.
              </p>
            )}
          </section>
        </>
      )}

      {deletingEntry && (
        <ConfirmDeleteModal
          title="Delete timesheet entry?"
          description={`Remove "${deletingEntry.description}" (${fmtHours(deletingEntry.minutes)})?`}
          onConfirm={async () => {
            await timesheetsApi.deleteEntry(deletingEntry.id);
            if (editingEntry?.id === deletingEntry.id) resetEntryForm();
            reload();
            showToast('Entry deleted.');
          }}
          onClose={() => setDeletingEntry(null)}
        />
      )}

      {submitModalOpen && selectedDay && (
        <Modal
          title={`Submit timesheet for ${dayLabel(selectedDay.workDate)}`}
          onClose={() => setSubmitModalOpen(false)}
        >
          <form onSubmit={handleSubmitDay} noValidate>
            <p className="note" style={{ marginTop: -6 }}>
              {fmtHours(selectedDay.totalMinutes)} across {selectedDay.entries.length} entries
              will be locked and sent for approval.
            </p>
            <label className="f">
              <span>Blockers (optional)</span>
              <textarea
                name="blockers"
                maxLength={2000}
                value={blockers}
                onChange={(e) => setBlockers(e.target.value)}
                placeholder="Anything blocking your progress?"
              />
            </label>
            <label className="f">
              <span>Plan for next working day (optional)</span>
              <textarea
                name="nextPlan"
                maxLength={2000}
                value={nextPlan}
                onChange={(e) => setNextPlan(e.target.value)}
                placeholder="What will you focus on next?"
              />
            </label>
            {submitError && (
              <p className="err" role="alert">
                {submitError}
              </p>
            )}
            <div className="row end" style={{ marginTop: 12 }}>
              <Button onClick={() => setSubmitModalOpen(false)} disabled={isSubmittingDay}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={isSubmittingDay}>
                {isSubmittingDay ? 'Submitting…' : 'Submit timesheet'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
};
