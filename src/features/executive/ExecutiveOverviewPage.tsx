import React, { useState } from 'react';
import { Link } from 'react-router';
import { PaginationBar } from '@/components/shared/PaginationBar';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/context/auth';
import { useOrgLookups } from '@/features/people/hooks/useOrgLookups';
import { useApiResource } from '@/hooks/useApiResource';
import { usePagedList } from '@/hooks/usePagedList';
import { executiveApi } from '@/services/api/executiveApi';
import type {
  EngineerWorkloadResponse,
  ExecutiveHeadcountResponse,
  ExecutiveKpiResponse,
  ExecutiveWorkloadQueryParams,
  HeadcountEmployeeItemResponse,
  HeadcountEmployeesQueryParams,
} from '@/types/executive';
import { formatShortDate } from '@/utils/formatters';

interface DrilldownSelection {
  title: string;
  filters: Omit<HeadcountEmployeesQueryParams, 'page' | 'size' | 'sort' | 'q'>;
}

const HeadcountDrilldownModal: React.FC<{
  selection: DrilldownSelection;
  onClose: () => void;
}> = ({ selection, onClose }) => {
  const {
    items: employees,
    pageMeta,
    q,
    isLoading,
    error,
    setPage,
    setSize,
    setQ,
  } = usePagedList<HeadcountEmployeeItemResponse, HeadcountEmployeesQueryParams>(
    executiveApi.listHeadcountEmployees,
    {
      initialSize: 10,
      initialSort: 'fullName,asc',
      initialFilters: selection.filters,
    }
  );

  return (
    <Modal title={selection.title} wide onClose={onClose}>
      <div className="row mb" style={{ justifyContent: 'space-between' }}>
        <div className="tsw">
          <Icon name="search" />
          <input
            type="search"
            placeholder="Search name or email"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            style={{ width: 260 }}
            aria-label="Search employees"
          />
        </div>
        <span className="note">
          {pageMeta.totalElements} employee{pageMeta.totalElements === 1 ? '' : 's'}
        </span>
      </div>

      {error && (
        <p className="err mb" role="alert">
          {error.message}
        </p>
      )}

      <div className="scroll">
        <table className="stack">
          <thead>
            <tr>
              <th>Person</th>
              <th>Location</th>
              <th>CoE lab</th>
              <th>Reports to</th>
              <th className="num">Capacity</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && employees.length === 0 ? (
              <tr>
                <td colSpan={5} className="empty">
                  Loading employees…
                </td>
              </tr>
            ) : employees.length === 0 ? (
              <tr>
                <td colSpan={5} className="empty">
                  No employees match.
                </td>
              </tr>
            ) : (
              employees.map((emp) => (
                <tr key={emp.id}>
                  <td data-label="Person">
                    <Link to={`/engineers/${emp.id}`} onClick={onClose}>
                      <b>{emp.fullName}</b>
                    </Link>
                    <small>{emp.designationName}</small>
                  </td>
                  <td data-label="Location">{emp.locationName}</td>
                  <td data-label="CoE lab">{emp.coeLabName || '—'}</td>
                  <td data-label="Reports to">{emp.managerName || '—'}</td>
                  <td data-label="Capacity" className="num">{emp.capacityHours != null ? `${emp.capacityHours} h` : '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar
        pageMeta={pageMeta}
        isLoading={isLoading}
        onPageChange={setPage}
        onSizeChange={setSize}
      />
    </Modal>
  );
};

export const ExecutiveOverviewPage: React.FC = () => {
  const { currentUser } = useAuth();
  const lookups = useOrgLookups();

  const {
    data: kpis,
    error: kpiError,
  } = useApiResource<ExecutiveKpiResponse>('executive:kpis', (signal) =>
    executiveApi.getKpis(signal)
  );

  const {
    data: headcount,
    error: hcError,
    isLoading: hcLoading,
  } = useApiResource<ExecutiveHeadcountResponse>('executive:headcount', (signal) =>
    executiveApi.getHeadcount(signal)
  );

  const {
    items: workloadRows,
    pageMeta,
    q,
    filters,
    isLoading: wlLoading,
    error: wlError,
    setPage,
    setSize,
    setQ,
    setFilters,
  } = usePagedList<EngineerWorkloadResponse, ExecutiveWorkloadQueryParams>(
    executiveApi.listWorkload,
    {
      initialSort: 'utilisationPercent,desc',
      initialFilters: {
        locationCode: undefined,
        coeCode: undefined,
      },
    }
  );

  const [drilldown, setDrilldown] = useState<DrilldownSelection | null>(null);

  if (!currentUser) return null;

  const locationCode = filters.locationCode ?? '';
  const coeCode = filters.coeCode ?? '';
  const hasWorkloadFilters = Boolean(q || locationCode || coeCode);

  return (
    <>
      <div className="head">
        <div>
          <h1>
            {headcount
              ? `${headcount.employeesOverall} people${kpis ? `, ${Math.round(kpis.averageUtilisationPercent)}% utilised` : ''}`
              : 'Executive overview'}
          </h1>
          <p className="sub">
            {kpis
              ? `Organisation snapshot as of ${formatShortDate(kpis.asOfDate)} (${formatShortDate(kpis.periodStart)} – ${formatShortDate(kpis.periodEnd)}).`
              : 'Headcount, utilisation, projects, and daily logs across all locations.'}
          </p>
        </div>
        <Link to="/projects" className="btn primary">
          View projects
        </Link>
      </div>

      {kpiError && (
        <p className="err mb" role="alert">
          {kpiError.message}
        </p>
      )}

      <div className="kpis">
        <div className="kpi hl">
          <b>{kpis ? `${Math.round(kpis.averageUtilisationPercent)}%` : '—'}</b>
          <span>Average utilisation</span>
        </div>
        <div className="kpi">
          <b>
            {kpis ? `${kpis.overCapacityEngineers} / ${kpis.underCapacityEngineers}` : '—'}
          </b>
          <span>Over / under capacity</span>
        </div>
        <div className="kpi">
          <b>{kpis?.activeProjects ?? '—'}</b>
          <span>Active projects</span>
        </div>
        <div className="kpi">
          <b>{kpis?.openTasks ?? '—'}</b>
          <span>Open tasks ({kpis?.overdueTasks ?? 0} overdue)</span>
        </div>
        <div className="kpi">
          <b>
            {kpis ? `${Math.round(kpis.dailyLogCompletion.completionPercent)}%` : '—'}
          </b>
          <span>
            Daily logs ({kpis?.dailyLogCompletion.loggedCount ?? 0}/
            {kpis?.dailyLogCompletion.expectedCount ?? 0})
          </span>
        </div>
      </div>

      {hcError && (
        <p className="err mb" role="alert">
          {hcError.message}
        </p>
      )}

      <section className="panel mb">
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
          <h2 style={{ margin: 0 }}>Headcount</h2>
          <span className="note">Select any number to drill down into employees</span>
        </div>

        {hcLoading && !headcount ? (
          <p className="note" style={{ margin: 0 }}>
            Loading headcount…
          </p>
        ) : headcount ? (
          <>
            <div className="hc-tiles">
              <button
                type="button"
                className="hc-tile hl"
                onClick={() => setDrilldown({ title: 'All active employees', filters: {} })}
              >
                <b>{headcount.employeesOverall}</b>
                <span>Employees overall</span>
              </button>

              {headcount.coeLabCounts.map((c) => (
                <button
                  key={c.coeLabId}
                  type="button"
                  className="hc-tile"
                  onClick={() =>
                    setDrilldown({
                      title: `${c.coeName} (${c.locationName})`,
                      filters: { coeCode: c.coeCode },
                    })
                  }
                >
                  <b>{c.count}</b>
                  <span>{c.coeName}</span>
                </button>
              ))}

              <button
                type="button"
                className="hc-tile"
                onClick={() =>
                  setDrilldown({
                    title: 'Outside CoE labs',
                    filters: { outsideCoe: true },
                  })
                }
              >
                <b>{headcount.outsideCoesCount}</b>
                <span>Outside CoEs</span>
              </button>
            </div>

            {headcount.locationCounts.length > 0 && (
              <div className="hc-locs">
                <span className="note">By location</span>
                {headcount.locationCounts.map((l) => (
                  <button
                    key={l.locationId}
                    type="button"
                    className="chip"
                    onClick={() =>
                      setDrilldown({
                        title: `Location: ${l.locationName}`,
                        filters: { locationCode: l.locationCode },
                      })
                    }
                  >
                    {l.locationName}
                    <b>{l.count}</b>
                  </button>
                ))}
              </div>
            )}

            <div className="scroll">
              <table className="hc">
                <thead>
                  <tr>
                    <th>Designation</th>
                    {headcount.coeLabCounts.map((c) => (
                      <th key={c.coeLabId} className="num">
                        {c.coeName}
                      </th>
                    ))}
                    <th className="num">Outside CoEs</th>
                    <th className="num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {headcount.designationMatrix.map((row) => (
                    <tr key={row.designationCode}>
                      <td>{row.designationName}</td>
                      {row.coeCells.map((cell) => (
                        <td key={cell.coeLabId} className="num">
                          {cell.count > 0 ? (
                            <button
                              type="button"
                              className="hcell"
                              onClick={() =>
                                setDrilldown({
                                  title: `${row.designationName} · ${cell.coeName}`,
                                  filters: {
                                    designationCode: row.designationCode,
                                    coeCode: cell.coeCode,
                                  },
                                })
                              }
                            >
                              {cell.count}
                            </button>
                          ) : (
                            <span className="hzero">0</span>
                          )}
                        </td>
                      ))}
                      <td className="num">
                        {row.outsideCoesCount > 0 ? (
                          <button
                            type="button"
                            className="hcell"
                            onClick={() =>
                              setDrilldown({
                                title: `${row.designationName} · Outside CoEs`,
                                filters: {
                                  designationCode: row.designationCode,
                                  outsideCoe: true,
                                },
                              })
                            }
                          >
                            {row.outsideCoesCount}
                          </button>
                        ) : (
                          <span className="hzero">0</span>
                        )}
                      </td>
                      <td className="num">
                        {row.total > 0 ? (
                          <button
                            type="button"
                            className="hcell"
                            onClick={() =>
                              setDrilldown({
                                title: row.designationName,
                                filters: { designationCode: row.designationCode },
                              })
                            }
                          >
                            {row.total}
                          </button>
                        ) : (
                          <span className="hzero">0</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td>Total</td>
                    {headcount.columnTotals.coeCells.map((cell) => (
                      <td key={cell.coeLabId} className="num">
                        {cell.count}
                      </td>
                    ))}
                    <td className="num">{headcount.columnTotals.outsideCoesCount}</td>
                    <td className="num">{headcount.columnTotals.overallTotal}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        ) : null}
      </section>

      <section className="panel">
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
          <h2 style={{ margin: 0 }}>Engineer workload</h2>
          <div className="row">
            <div className="tsw">
              <Icon name="search" />
              <input
                type="search"
                placeholder="Search engineer"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                style={{ width: 220 }}
                aria-label="Search engineer workload"
              />
            </div>

            {lookups.locations.length > 0 && (
              <select
                value={locationCode}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    locationCode: e.target.value || undefined,
                  }))
                }
                style={{ maxWidth: 180 }}
                aria-label="Filter workload by location"
              >
                <option value="">All locations</option>
                {lookups.locations.map((l) => (
                  <option key={l.id} value={l.code}>
                    {l.name}
                  </option>
                ))}
              </select>
            )}

            {lookups.coeLabs.length > 0 && (
              <select
                value={coeCode}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    coeCode: e.target.value || undefined,
                  }))
                }
                style={{ maxWidth: 180 }}
                aria-label="Filter workload by CoE lab"
              >
                <option value="">All CoEs</option>
                {lookups.coeLabs.map((c) => (
                  <option key={c.id} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}

            {hasWorkloadFilters && (
              <Button
                size="small"
                onClick={() => {
                  setQ('');
                  setFilters({ locationCode: undefined, coeCode: undefined });
                }}
              >
                Clear
              </Button>
            )}
          </div>
        </div>

        {wlError && (
          <p className="err mb" role="alert">
            {wlError.message}
          </p>
        )}

        <div className="scroll">
          <table className="stack">
            <thead>
              <tr>
                <th>Engineer</th>
                <th>Location / CoE</th>
                <th>Utilisation</th>
                <th className="num">Planned / Cap</th>
                <th className="num">Actual h</th>
                <th className="num">Projects</th>
                <th className="num">Open tasks</th>
                <th>Flag</th>
              </tr>
            </thead>
            <tbody>
              {wlLoading && workloadRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="empty">
                    Loading workload…
                  </td>
                </tr>
              ) : workloadRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="empty">
                    No engineers match these filters.
                  </td>
                </tr>
              ) : (
                workloadRows.map((w) => {
                  const pct = Math.round(w.utilisationPercent);
                  return (
                    <tr key={w.userId}>
                      <td data-label="Engineer">
                        <Link to={`/engineers/${w.userId}`}>
                          <b>{w.fullName}</b>
                        </Link>
                        <small>{w.designationName}</small>
                      </td>
                      <td data-label="Location / CoE">
                        {w.locationName}
                        <small>{w.coeLabName || '—'}</small>
                      </td>
                      <td data-label="Utilisation">
                        <div className="loadcell">
                          <div className={`ubar${w.overCapacity ? ' hot' : ''}`}>
                            <span style={{ width: `${Math.min(100, pct)}%` }} />
                          </div>
                          <span className="num">{pct}%</span>
                        </div>
                      </td>
                      <td data-label="Planned / Cap" className="num">
                        {w.plannedHoursWeek} / {w.capacityHours} h
                      </td>
                      <td data-label="Actual h" className="num">{Number(w.actualHours.toFixed(1))}</td>
                      <td data-label="Projects" className="num">{w.activeProjectsCount}</td>
                      <td data-label="Open tasks" className="num">{w.openTasksCount}</td>
                      <td data-label="Flag">
                        {w.overCapacity ? (
                          <span className="badge bad">Over capacity</span>
                        ) : w.underCapacity ? (
                          <span className="badge warn">Under 50%</span>
                        ) : null}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          pageMeta={pageMeta}
          isLoading={wlLoading}
          onPageChange={setPage}
          onSizeChange={setSize}
        />
      </section>

      {drilldown && (
        <HeadcountDrilldownModal selection={drilldown} onClose={() => setDrilldown(null)} />
      )}
    </>
  );
};
