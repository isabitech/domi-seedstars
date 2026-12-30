import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axiosInstance from '../../instance/axiosInstance';

export interface AjoClientFields {
  clientName: string;
  phone: string;
  residentialAddress: string;
  averageContribution: number;
  nextOfKinName: string;
  nextOfKinPhone: string;
  nextOfKinAddress: string;
  ajoType: string;
  /** YYYY-MM-DD */
  joiningDate: string;
  boInCharge: string;
  bmInCharge: string;
}

export interface AjoClient extends AjoClientFields {
  _id: string;
  photo: string | null;
  branch?: { _id: string; name: string; code: string };
  createdBy?: { name: string } | string;
  createdAt: string;
  updatedAt: string;
}

export interface AjoClientInput extends AjoClientFields {
  /** Data URL = new picture, null = remove it, undefined = keep the current one. */
  photo?: string | null;
}

export interface AjoClientStats {
  totalClients: number;
  branches: { branchId: string; branchName: string; branchCode: string; totalClients: number }[];
}

interface ListParams {
  page: number;
  limit: number;
  branchId?: string;
  search?: string;
  ajoType?: string;
}

// Keeps Head Office up to date with what the branches register.
const LIVE = { staleTime: 0, refetchInterval: 60 * 1000, refetchOnWindowFocus: true } as const;

export const useListAjoClients = (params: ListParams) =>
  useQuery({
    queryKey: ['ajo-clients', 'list', params],
    queryFn: async (): Promise<{ clients: AjoClient[]; total: number }> =>
      (await axiosInstance.get('/ajo-clients', { params })).data.data,
    ...LIVE,
  });

export const useGetAjoClientStats = () =>
  useQuery({
    queryKey: ['ajo-clients', 'stats'],
    queryFn: async (): Promise<AjoClientStats> => (await axiosInstance.get('/ajo-clients/stats')).data.data,
    ...LIVE,
  });

export const useDeleteAjoClient = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => axiosInstance.delete(`/ajo-clients/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ajo-clients'] }),
  });
};

export const useSaveAjoClient = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...input }: AjoClientInput & { id?: string }) =>
      id ? axiosInstance.put(`/ajo-clients/${id}`, input) : axiosInstance.post('/ajo-clients', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ajo-clients'] }),
  });
};
