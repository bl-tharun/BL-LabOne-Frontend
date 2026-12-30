import type {
  TimesheetDayResponse,
  TimesheetEntryRequest,
  TimesheetEntryResponse,
  TimesheetSubmitRequest,
  TimesheetWeekResponse,
} from '@/types/timesheets';
import { apiClient } from './client';
import { ENDPOINTS } from './endpoints';
import { cleanQueryParams } from './queryParams';

export const timesheetsApi = {
  async getMyWeek(week?: string, signal?: AbortSignal): Promise<TimesheetWeekResponse> {
    const { data } = await apiClient.get<TimesheetWeekResponse>(ENDPOINTS.TIMESHEETS.ME, {
      params: cleanQueryParams(week ? { week } : undefined),
      signal,
    });
    return data;
  },

  async addEntry(date: string, payload: TimesheetEntryRequest): Promise<TimesheetEntryResponse> {
    const { data } = await apiClient.post<TimesheetEntryResponse>(
      ENDPOINTS.TIMESHEETS.meDayEntries(date),
      payload
    );
    return data;
  },

  async updateEntry(id: string, payload: TimesheetEntryRequest): Promise<TimesheetEntryResponse> {
    const { data } = await apiClient.put<TimesheetEntryResponse>(
      ENDPOINTS.TIMESHEETS.entryById(id),
      payload
    );
    return data;
  },

  async deleteEntry(id: string): Promise<void> {
    await apiClient.delete(ENDPOINTS.TIMESHEETS.entryById(id));
  },

  async submitDay(date: string, payload: TimesheetSubmitRequest): Promise<TimesheetDayResponse> {
    const { data } = await apiClient.post<TimesheetDayResponse>(
      ENDPOINTS.TIMESHEETS.meDaySubmit(date),
      payload
    );
    return data;
  },
};
