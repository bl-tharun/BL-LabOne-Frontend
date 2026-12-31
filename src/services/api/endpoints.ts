export const ENDPOINTS = {
  AUTH: {
    GOOGLE: '/auth/google',
    DEV_SIGN_IN: '/auth/dev-sign-in',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
  },
  ME: '/me',
  LOCATIONS: {
    BASE: '/locations',
    byId: (id: string) => `/locations/${encodeURIComponent(id)}`,
  },
  COE_LABS: {
    BASE: '/coe-labs',
    byId: (id: string) => `/coe-labs/${encodeURIComponent(id)}`,
  },
  DESIGNATIONS: {
    BASE: '/designations',
    byCode: (code: string) => `/designations/${encodeURIComponent(code)}`,
  },
  USERS: {
    BASE: '/users',
    byId: (id: string) => `/users/${encodeURIComponent(id)}`,
    skills: (id: string) => `/users/${encodeURIComponent(id)}/skills`,
    status: (id: string) => `/users/${encodeURIComponent(id)}/status`,
  },
  IMPORTS: {
    TEAM_SHEET: '/imports/team-sheet',
  },
  PROJECTS: {
    BASE: '/projects',
    byId: (id: string) => `/projects/${encodeURIComponent(id)}`,
    members: (id: string) => `/projects/${encodeURIComponent(id)}/members`,
    memberById: (id: string, userId: string) =>
      `/projects/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}`,
  },
  TIMESHEETS: {
    ME: '/timesheets/me',
    meDayEntries: (date: string) => `/timesheets/me/${encodeURIComponent(date)}/entries`,
    meDaySubmit: (date: string) => `/timesheets/me/${encodeURIComponent(date)}/submit`,
    entryById: (id: string) => `/timesheet-entries/${encodeURIComponent(id)}`,
  },
  EXECUTIVE: {
    KPIS: '/reports/executive/kpis',
    HEADCOUNT: '/reports/executive/headcount',
    HEADCOUNT_EMPLOYEES: '/reports/executive/headcount/employees',
    WORKLOAD: '/reports/executive/workload',
  },
  TASKS: {
    BASE: '/tasks',
    byProject: (projectId: string) => `/projects/${encodeURIComponent(projectId)}/tasks`,
    byId: (id: string) => `/tasks/${encodeURIComponent(id)}`,
    status: (id: string) => `/tasks/${encodeURIComponent(id)}/status`,
    candidates: (id: string) => `/tasks/${encodeURIComponent(id)}/candidates`,
    assignment: (id: string) => `/tasks/${encodeURIComponent(id)}/assignment`,
  },
} as const;
