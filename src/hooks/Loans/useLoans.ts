import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axiosInstance from '../../instance/axiosInstance';
import type { Gender, LoanType } from '../../utils/loanTypes';

export type LoanStatus = 'pending' | 'approved' | 'rejected' | 'successful';
export type LoanAction = 'edit' | 'resubmit' | 'approve' | 'reject' | 'disburse';

export interface LoanFormValues {
  borrower: {
    fullName: string; phone: string; gender: Gender; idType: string; idNumber: string;
    residentialAddress: string; businessAddress: string; occupation: string; age: number; dependants: number;
    maritalStatus: string; businessDuration: string; averageMonthlyIncome: number; religion: string;
    membershipDate: string; loanNumber: string;
  };
  guarantor: {
    fullName: string; phone: string; residentialAddress: string; businessAddress: string;
    occupation: string; age: number; dependants: number; relationship: string;
  };
  previousLoan: { lastLoanDate: string | null; lastLoanAmount: number | null; currentSavingsBalance: number };
  loan: {
    amountApplied: number; loanType: LoanType; outstandingLoan: number; savings: number;
    insurance: number; form: number; registration: number; fines: number;
  };
  bank: { accountNumber: string; accountName: string; bankName: string };
}

/** photo: data URL = new picture, null = remove it, undefined = keep the current one. */
export type LoanInput = LoanFormValues & { photo?: string | null };

type Person = { _id: string; name: string } | null;
type BranchRef = { _id: string; name: string; code: string };

export interface LoanSnapshot extends LoanFormValues {
  photo: string | null;
  totalDeductions: number;
  netPayable: number;
}

export interface LoanHistoryEntry {
  action: string;
  status: LoanStatus;
  byName?: string;
  at: string;
  note?: string;
  changes?: { field: string; from: string | number | null; to: string | number | null }[];
}

export interface LoanApplication extends LoanSnapshot {
  _id: string;
  reference: string;
  branch: BranchRef | null;
  status: LoanStatus;
  submittedBy?: Person;
  submittedAt: string;
  branchApprovedBy?: Person;
  branchApprovedAt?: string;
  branchApprovedOnBehalf?: boolean;
  approvedBy?: Person;
  approvedAt?: string;
  rejectedBy?: Person;
  rejectedAt?: string;
  rejectedStage?: 'branch' | 'head_office';
  rejectionReason?: string;
  disbursedBy?: Person;
  disbursedAt?: string;
  disbursementDate?: string | null;
  original: LoanSnapshot;
  history: LoanHistoryEntry[];
  version: number;
  /** What the signed-in user may do now, decided by the server. */
  actions: LoanAction[];
  needsAnotherApprover: boolean;
}

export interface LoanListItem {
  _id: string;
  reference: string;
  branch: BranchRef | null;
  status: LoanStatus;
  borrower: { fullName: string; phone: string; loanNumber: string };
  loan: { loanType: LoanType; amountApplied: number };
  totalDeductions: number;
  netPayable: number;
  submittedBy?: Person;
  submittedAt: string;
  rejectionReason?: string;
  rejectedStage?: 'branch' | 'head_office';
  branchApprovedAt?: string;
  branchApprovedOnBehalf?: boolean;
  disbursementDate?: string | null;
}

export type LoanStatusCounts = Record<LoanStatus, number>;
export interface LoanStats {
  totals: LoanStatusCounts;
  branches: ({ branchId: string; branchName: string; branchCode: string } & LoanStatusCounts)[];
}

export interface MonthlyBranchTotal { branchId: string; branchName: string; branchCode: string; count: number; amount: number; net: number }
export interface MonthlyTotals { month: string; count: number; amount: number; net: number; branches: MonthlyBranchTotal[] }

interface ListParams { page: number; limit: number; branchId?: string; status?: LoanStatus; search?: string }

// Keeps the branch and Head Office screens in step with each other.
const LIVE = { staleTime: 0, refetchInterval: 60 * 1000, refetchOnWindowFocus: true } as const;

export const useListLoans = (params: ListParams) =>
  useQuery({
    queryKey: ['loans', 'list', params],
    queryFn: async (): Promise<{ applications: LoanListItem[]; total: number }> =>
      (await axiosInstance.get('/loans', { params })).data.data,
    placeholderData: keepPreviousData,
    ...LIVE,
  });

export const useLoanStats = (branchId?: string) =>
  useQuery({
    queryKey: ['loans', 'stats', branchId],
    queryFn: async (): Promise<LoanStats> => (await axiosInstance.get('/loans/stats', { params: { branchId } })).data.data,
    ...LIVE,
  });

export const useMonthlyLoans = (month: string, branchId?: string) =>
  useQuery({
    queryKey: ['loans', 'monthly', month, branchId],
    queryFn: async (): Promise<MonthlyTotals> =>
      (await axiosInstance.get('/loans/monthly', { params: { month, branchId } })).data.data,
    ...LIVE,
  });

export interface Disbursement extends LoanListItem {
  disbursementDate: string;
  disbursedBy?: Person;
}

export const useDisbursementRoll = (params: { month: string; page: number; limit: number; branchId?: string; search?: string }) =>
  useQuery({
    queryKey: ['loans', 'disbursements', params],
    queryFn: async (): Promise<{ disbursements: Disbursement[]; total: number }> =>
      (await axiosInstance.get('/loans/disbursements', { params })).data.data,
    placeholderData: keepPreviousData,
    ...LIVE,
  });

/** The twelve months ending with the given one. */
export const useDisbursementTrend = (month: string, branchId?: string) =>
  useQuery({
    queryKey: ['loans', 'trend', month, branchId],
    queryFn: async (): Promise<{ month: string; count: number; amount: number }[]> =>
      (await axiosInstance.get('/loans/disbursements/trend', { params: { month, branchId } })).data.data.months,
    ...LIVE,
  });

export const useLoan = (id?: string) =>
  useQuery({
    queryKey: ['loans', 'detail', id],
    queryFn: async (): Promise<LoanApplication> => (await axiosInstance.get(`/loans/${id}`)).data.data.application,
    enabled: !!id,
    ...LIVE,
  });

const useLoanMutation = <T,>(mutationFn: (input: T) => Promise<LoanApplication>) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    // Also after an error: someone else may have changed the application first.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['loans'] }),
  });
};

export const useSaveLoan = () =>
  useLoanMutation(async ({ id, version, ...input }: LoanInput & { id?: string; version?: number }) => {
    const { data } = id
      ? await axiosInstance.put(`/loans/${id}`, { ...input, version })
      : await axiosInstance.post('/loans', input);
    return data.data.application;
  });

export const useLoanAction = () =>
  useLoanMutation(async ({ id, action, ...body }: {
    id: string; action: Exclude<LoanAction, 'edit'>; version: number; reason?: string; disbursementDate?: string;
  }) => (await axiosInstance.post(`/loans/${id}/${action}`, body)).data.data.application);
