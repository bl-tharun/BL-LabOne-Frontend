import type { PageQueryParams } from './api';

export interface DailyLogCompletion {
  loggedCount: number;
  expectedCount: number;
  completionPercent: number;
  date: string;
}

export interface ExecutiveKpiResponse {
  averageUtilisationPercent: number;
  overCapacityEngineers: number;
  underCapacityEngineers: number;
  openTasks: number;
  overdueTasks: number;
  activeProjects: number;
  dailyLogCompletion: DailyLogCompletion;
  periodStart: string;
  periodEnd: string;
  asOfDate: string;
  unsupportedMetrics: string[];
}

export interface CoeLabCount {
  coeLabId: string;
  coeCode: string;
  coeName: string;
  locationCode: string;
  locationName: string;
  count: number;
}

export interface LocationCount {
  locationId: string;
  locationCode: string;
  locationName: string;
  count: number;
  allLocations: boolean;
}

export interface CoeCellCount {
  coeLabId: string;
  coeCode: string;
  coeName: string;
  count: number;
}

export interface DesignationMatrixRow {
  designationCode: string;
  designationName: string;
  rank: number;
  coeCells: CoeCellCount[];
  outsideCoesCount: number;
  total: number;
}

export interface DesignationMatrixTotals {
  coeCells: CoeCellCount[];
  outsideCoesCount: number;
  overallTotal: number;
}

export interface ExecutiveHeadcountResponse {
  employeesOverall: number;
  coeLabCounts: CoeLabCount[];
  outsideCoesCount: number;
  locationCounts: LocationCount[];
  designationMatrix: DesignationMatrixRow[];
  columnTotals: DesignationMatrixTotals;
}

export interface HeadcountEmployeeItemResponse {
  id: string;
  fullName: string;
  email: string;
  designationCode: string;
  designationName: string;
  locationCode: string;
  locationName: string;
  coeLabCode: string | null;
  coeLabName: string | null;
  managerName: string | null;
  capacityHours: number | null;
  status: string;
}

export interface EngineerWorkloadResponse {
  userId: string;
  fullName: string;
  email: string;
  designationCode: string;
  designationName: string;
  locationName: string;
  coeLabName: string | null;
  capacityHours: number;
  plannedHoursWeek: number;
  actualHours: number;
  utilisationPercent: number;
  classHours: number;
  classSessions: number;
  activeProjectsCount: number;
  openTasksCount: number;
  overCapacity: boolean;
  underCapacity: boolean;
}

export type HeadcountEmployeesQueryParams = PageQueryParams & {
  designationCode?: string;
  coeCode?: string;
  outsideCoe?: boolean;
  locationCode?: string;
  [key: string]: unknown;
};

export type ExecutiveWorkloadQueryParams = PageQueryParams & {
  fromDate?: string;
  toDate?: string;
  locationCode?: string;
  coeCode?: string;
  [key: string]: unknown;
};
