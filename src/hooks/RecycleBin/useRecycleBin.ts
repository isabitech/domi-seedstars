import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axiosInstance from '../../instance/axiosInstance';

export type RecycleBinType = 'loan' | 'ajo' | 'reg';

/** A deleted client. Holds every saved field; only the shared ones are typed. */
export interface DeletedRecord {
  _id: string;
  clientName: string;
  phone: string;
  branch?: { _id: string; name: string; code: string } | null;
  deletedAt: string;
  deletedBy?: { name: string } | null;
  [field: string]: unknown;
}

interface ListParams {
  page: number;
  limit: number;
  branchId?: string;
  search?: string;
}

export const useListDeleted = (type: RecycleBinType, params: ListParams) =>
  useQuery({
    queryKey: ['recycle-bin', type, params],
    queryFn: async (): Promise<{ records: DeletedRecord[]; total: number }> =>
      (await axiosInstance.get(`/recycle-bin/${type}`, { params })).data.data,
    staleTime: 0,
  });

export const useRecycleBinCounts = (branchId?: string) =>
  useQuery({
    queryKey: ['recycle-bin', 'counts', branchId],
    queryFn: async (): Promise<Record<RecycleBinType, number>> =>
      (await axiosInstance.get('/recycle-bin/counts', { params: { branchId } })).data.data,
    staleTime: 0,
  });

interface RecordRef {
  type: RecycleBinType;
  id: string;
}

const useBinAction = (action: (record: RecordRef) => Promise<unknown>) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    // Client lists, statistics and dashboards all depend on what is in the bin.
    onSettled: () => queryClient.invalidateQueries(),
  });
};

export const useRestoreRecord = () =>
  useBinAction(({ type, id }) => axiosInstance.post(`/recycle-bin/${type}/${id}/restore`));

export const usePurgeRecord = () =>
  useBinAction(({ type, id }) => axiosInstance.delete(`/recycle-bin/${type}/${id}`));
