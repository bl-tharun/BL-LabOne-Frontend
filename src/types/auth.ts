export type UserLevel =
  | 'DIRECTOR'
  | 'COO'
  | 'CTO'
  | 'COE_HEAD'
  | 'APH'
  | 'ENG_HEAD'
  | 'MODULE_LEAD'
  | 'SSE'
  | 'SE'
  | 'ASE';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  level: UserLevel;
  loc: string;
  active: boolean;
}

export interface GoogleAuthPayload {
  code: string;
  redirectUri: string;
}

export interface AuthSessionResponse {
  user: AuthUser;
  accessToken?: string;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
}