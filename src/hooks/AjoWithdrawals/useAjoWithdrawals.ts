import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axiosInstance from '../../instance/axiosInstance';
import type { HistoryEntry } from '../../components/applications/HistoryTimeline';

export type WithdrawalStatus = 'pending' | 'approved' | 'rejected' | 'successful';
export type WithdrawalAction = 'edit' | 'resubmit' | 'approve' | 'reject' | 'complete';

export interface WithdrawalForm {
  client: { name: string; phone: string; residentialAddress: string };
  finance: { withdrawalAmount: number; totalContributed: number; charges: number };
  dates: { withdrawalDate: string; expectedDate: string };
  bank: { accountNumber: string; accountName: string; bankName: string };
}

export interface WithdrawalSnapshot extends WithdrawalForm {
  totalPayable: number;
}

type Person = { _id: string; name: string } | null;

interface WithdrawalBase {
  _id: string;
  reference: string;
  branch: { _id: string; name: string; code: string } | null;
  status: WithdrawalStatus;
  submittedBy?: Person;
  submittedAt: string;
  rejectionReason?: string;
  rejectedStage?: 'branch' | 'head_office';
  branchApprovedAt?: string;
  branchApprovedOnBehalf?: boolean;
}

export interface Withdrawal extends WithdrawalSnapshot, WithdrawalBase {
  branchApprovedBy?: Person;
  approvedBy?: Person;
  approvedAt?: string;
  rejectedBy?: Person;
  rejectedAt?: string;
  completedBy?: Person;
  completedAt?: string;
  original: WithdrawalSnapshot;
  history: HistoryEntry[];
  version: number;
  /** What the signed-in user may do now, decided by the server. */
  actions: WithdrawalAction[];
  needsAnotherApprover: boolean;
}

export type WithdrawalListItem = WithdrawalBase & Pick<WithdrawalSnapshot, 'finance' | 'dates' | 'totalPayable'>
  & { client: { name: string; phone: string } };

type Counts = Record<WithdrawalStatus, number>;
interface WithdrawalStats {
  totals: Counts;
  branches: ({ branchId: string; branchName: string; branchCode: string } & Counts)[];
}

interface ListParams { page: number; limit: number; branchId?: string; status?: WithdrawalStatus; search?: string }

const URL = '/ajo-withdrawals';
// Keeps the branch and Head Office screens in step with each other.
const LIVE = { staleTime: 0, refetchInterval: 60 * 1000, refetchOnWindowFocus: true } as const;

export const useListWithdrawals = (params: ListParams) =>
  useQuery({
    queryKey: ['ajo-withdrawals', 'list', params],
    queryFn: async (): Promise<{ applications: WithdrawalListItem[]; total: number }> =>
      (await axiosInstance.get(URL, { params })).data.data,
    placeholderData: keepPreviousData,
    ...LIVE,
  });

export const useWithdrawalStats = (branchId?: string) =>
  useQuery({
    queryKey: ['ajo-withdrawals', 'stats', branchId],
    queryFn: async (): Promise<WithdrawalStats> => (await axiosInstance.get(`${URL}/stats`, { params: { branchId } })).data.data,
    ...LIVE,
  });

export const useWithdrawal = (id?: string) =>
  useQuery({
    queryKey: ['ajo-withdrawals', 'detail', id],
    queryFn: async (): Promise<Withdrawal> => (await axiosInstance.get(`${URL}/${id}`)).data.data.application,
    enabled: !!id,
    ...LIVE,
  });

const useWithdrawalMutation = <T,>(mutationFn: (input: T) => Promise<Withdrawal>) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    // Also after an error: someone else may have changed the application first.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['ajo-withdrawals'] }),
  });
};

export const useSaveWithdrawal = () =>
  useWithdrawalMutation(async ({ id, version, ...form }: WithdrawalForm & { id?: string; version?: number }) => {
    const { data } = id ? await axiosInstance.put(`${URL}/${id}`, { ...form, version }) : await axiosInstance.post(URL, form);
    return data.data.application;
  });

export const useWithdrawalAction = () =>
  useWithdrawalMutation(async ({ id, action, ...body }: {
    id: string; action: Exclude<WithdrawalAction, 'edit'>; version: number; reason?: string;
  }) => (await axiosInstance.post(`${URL}/${id}/${action}`, body)).data.data.application);
