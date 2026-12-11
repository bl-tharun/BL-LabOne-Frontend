export interface LocationResponse {
  id: string;
  code: string;
  name: string;
  kind: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LocationRequest {
  code: string;
  name: string;
  kind?: string | null;
}

export interface CoeLabResponse {
  id: string;
  code: string;
  name: string;
  university: string;
  locationId: string;
  headUserId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CoeLabRequest {
  code: string;
  name: string;
  university: string;
  locationId: string;
  headUserId?: string | null;
}

export interface DesignationResponse {
  code: string;
  name: string;
  rank: number;
  homeView: string;
  logsTime: boolean;
  scopeLevel: string;
  permissions: string[];
}
