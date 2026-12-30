import { useQuery } from '@tanstack/react-query';
import axiosInstance from '../../instance/axiosInstance';
import type { Gender, LoanType } from '../../utils/loanTypes';

export interface ClientCounts {
  totalClients: number;
  status: { active: number; inactive: number };
  categories: Record<'loan_only' | 'savings_only' | 'loan_and_savings', number>;
  gender: Record<Gender | 'notRecorded', number>;
  loanTypes: Record<LoanType | 'notRecorded', number>;
}

export interface ClientStats extends ClientCounts {
  branches: (ClientCounts & { branchId: string; branchName: string })[];
}

const getClientStats = async (branchId?: string): Promise<ClientStats> => {
  const { data } = await axiosInstance.get('/clients/stats', { params: { branchId } });
  return data.data;
};

/** Leave branchId empty for all branches. Branch users always get their own branch. */
export const useGetClientStats = (branchId?: string) =>
  useQuery({
    queryKey: ['clients', 'stats', branchId],
    queryFn: () => getClientStats(branchId),
    staleTime: 2 * 60 * 1000,
  });
