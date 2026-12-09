import React, { useState } from 'react';
import {
  EXP_DAY,
  hrs,
  INITIAL_TIMESHEET_ROWS,
  TIMESHEET_DAYS,
  TIMESHEET_STATUS_LABELS,
  TIMESHEET_WEEKS,
} from '@/data/engineerMockData';
import { SampleDataBanner } from '@/components/shared/SampleDataBanner';
import { Button } from '@/components/ui/Button';

export const MyTimesheetPage: React.FC = () => {
  const [selectedWeek, setSelectedWeek] = useState(TIMESHEET_WEEKS[0].key);
  const currentWeekObj = TIMESHEET_WEEKS.find((w) => w.key === selectedWeek) || TIMESHEET_WEEKS[0];
  const status = currentWeekObj.status;

  const dayTotals = TIMESHEET_DAYS.map((_, i) =>
    INITIAL_TIMESHEET_ROWS.reduce((sum, r) => sum + r.cells[i], 0)
  );
  const weekTotal = dayTotals.reduce((a, b) => a + b, 0);

  return (
    <>
      <SampleDataBanner />

      <div className="head">
        <div>
          <h1>My timesheet · {currentWeekObj.label}</h1>
          <p className="sub">
            {hrs(weekTotal)} of 48 h ·{' '}
            <span
              className={`badge ${
                status === 'APPROVED'
                  ? 'ok'
                  : status === 'RETURNED'
                  ? 'bad'
                  : status === 'SUBMITTED'
                  ? 'warn'
                  : 'dim'
              }`}
            >
              {TIMESHEET_STATUS_LABELS[status]}
            </span>
          </p>
        </div>
        <div className="row">
          {(status === 'DRAFT' || status === 'RETURNED') && (
            <Button variant="primary" disabled title="Disabled in sample mode">
              Submit for approval
            </Button>
          )}
          {status === 'SUBMITTED' && (
            <Button disabled title="Disabled in sample mode">
              Withdraw to edit
            </Button>
          )}
        </div>
      </div>

      <div className="chips mb" role="group" aria-label="Pick a week">
        {TIMESHEET_WEEKS.map((w) => (
          <button
            key={w.key}
            type="button"
            className={`chip${selectedWeek === w.key ? ' on' : ''}`}
            aria-pressed={selectedWeek === w.key}
            onClick={() => setSelectedWeek(w.key)}
          >
            {w.label} · {TIMESHEET_STATUS_LABELS[w.status]}
          </button>
        ))}
      </div>

      <section className="panel mb">
        <div className="scroll">
          <table className="ts">
            <thead>
              <tr>
                <th>Work item</th>
                {TIMESHEET_DAYS.map((d) => (
                  <th key={d} className="num">
                    {d}
                  </th>
                ))}
                <th className="num">Total</th>
                <th className="num">Planned</th>
              </tr>
            </thead>
            <tbody>
              {INITIAL_TIMESHEET_ROWS.map((r) => {
                const rowTot = r.cells.reduce((a, b) => a + b, 0);
                const diff = r.planHours != null ? rowTot / 60 - r.planHours : 0;
                return (
                  <tr key={r.key}>
                    <td>
                      <b>{r.label}</b>
                      <small>{r.subtitle}</small>
                    </td>
                    {r.cells.map((m, i) => (
                      <td key={TIMESHEET_DAYS[i]} className="num">
                        {m ? +(m / 60).toFixed(1) : <span className="hzero">–</span>}
                      </td>
                    ))}
                    <td className="num">
                      <b>{hrs(rowTot)}</b>
                    </td>
                    <td className="num">
                      {r.planHours != null ? (
                        <>
                          {r.planHours} h/week
                          {Math.abs(diff) >= 0.5 && (
                            <small className="warn-t">
                              {diff > 0 ? '+' : ''}
                              {+diff.toFixed(1)} h vs plan
                            </small>
                          )}
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                );
              })}
              <tr className="tot">
                <td>
                  <b>Day total</b>
                  <small>Expected 8 h a day</small>
                </td>
                {dayTotals.map((m, i) => (
                  <td key={TIMESHEET_DAYS[i]} className="num">
                    <b className={m > 720 ? 'bad-t' : i < 2 && m < EXP_DAY ? 'warn-t' : undefined}>
                      {hrs(m)}
                    </b>
                  </td>
                ))}
                <td className="num">
                  <b>{hrs(weekTotal)}</b>
                </td>
                <td className="num note">of 48 h</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="note" style={{ marginBottom: 0 }}>
          Hours come from your daily logs. Add leave in the last row.
        </p>
      </section>
    </>
  );
};