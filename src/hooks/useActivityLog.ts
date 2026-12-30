import { keepPreviousData, useQuery } from '@tanstack/react-query';
import axiosInstance from '../instance/axiosInstance';

export interface Activity {
  _id: string;
  timestamp: string;
  meta: { userName: string; branchName?: string; operation: string; detail?: string; insideBranch: boolean };
}

interface ActivityParams { page: number; limit: number; branchId?: string; search?: string; startDate?: string; endDate?: string }

export const useActivityLog = (params: ActivityParams) =>
  useQuery({
    queryKey: ['activity-log', params],
    queryFn: async (): Promise<{ results: Activity[]; pagination: { total: number } }> =>
      (await axiosInstance.get('/audit-logs', { params: { ...params, action: 'HO_OPERATION' } })).data.data,
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
