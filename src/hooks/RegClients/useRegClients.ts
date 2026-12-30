import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axiosInstance from '../../instance/axiosInstance';

export interface RegClientFields {
  clientName: string;
  phone: string;
  residentialAddress: string;
  guarantorName: string;
  guarantorPhone: string;
  guarantorAddress: string;
  reason: string;
  savingsAmount: number;
  loanAmount: number;
  boInCharge: string;
  bmInCharge: string;
}

export interface RegClient extends RegClientFields {
  _id: string;
  /** Loan minus savings, calculated by the server. */
  balance: number;
  /** Set when the client was moved from Loan Clients, so the move can be undone. */
  sourceClient: string | null;
  branch?: { _id: string; name: string; code: string };
  createdAt: string;
}

export interface RegTotals {
  savings: number;
  loan: number;
  grossOutstanding: number;
  owedByClients: number;
  payableToClients: number;
}

interface ListParams { page: number; limit: number; branchId?: string; reason?: string; search?: string }

const URL = '/reg-clients';

export const useListRegClients = (params: ListParams) =>
  useQuery({
    queryKey: ['reg-clients', params],
    queryFn: async (): Promise<{ clients: RegClient[]; total: number; totals: RegTotals }> =>
      (await axiosInstance.get(URL, { params })).data.data,
    placeholderData: keepPreviousData,
    staleTime: 0,
    refetchInterval: 60 * 1000,
    refetchOnWindowFocus: true,
  });

const useRegMutation = <T,>(mutationFn: (input: T) => Promise<unknown>) => {
  const queryClient = useQueryClient();
  // Moving a client also changes Loan Clients, the statistics and the dashboards.
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries() });
};

/** clientId: the loan client being moved. id: the Reg client being edited. */
export const useSaveRegClient = () =>
  useRegMutation(({ id, ...input }: RegClientFields & { id?: string; clientId?: string }) =>
    (id ? axiosInstance.put(`${URL}/${id}`, input) : axiosInstance.post(URL, input)));

export const useDeleteRegClient = () => useRegMutation((id: string) => axiosInstance.delete(`${URL}/${id}`));

export const useReturnRegClient = () => useRegMutation((id: string) => axiosInstance.post(`${URL}/${id}/return`));
