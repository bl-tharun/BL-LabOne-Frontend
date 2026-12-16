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
    byId: (id: string) => `/imports/${encodeURIComponent(id)}`,
  },
} as const;
