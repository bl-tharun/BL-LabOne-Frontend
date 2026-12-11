export interface Designation {
  code: string;
  name: string;
  rank: number;
  logsTime: boolean;
}

export interface UserScope {
  level: string;
  description: string;
  locationId: string | null;
  coeLabId: string | null;
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  designation: Designation;
  scope: UserScope;
  homePage: string;
}

export interface AuthTokenResponse {
  token: string;
  expiresAt: string;
  // Present once the backend issues refresh tokens; older backends omit them.
  refreshToken?: string;
  refreshExpiresAt?: string;
}

export interface GoogleLoginRequest {
  idToken: string;
}

export interface DevSignInRequest {
  email: string;
}

export interface FieldError {
  field: string;
  message: string;
}

export interface ApiError {
  status: number;
  message: string;
  fieldErrors?: FieldError[];
}