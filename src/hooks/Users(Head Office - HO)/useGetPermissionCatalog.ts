import { useQuery } from '@tanstack/react-query';
import axiosInstance from '../../instance/axiosInstance';

export interface PermissionOption {
  key: string;
  scope: 'BR' | 'HO';
  label: string;
  /** Never ticked by default: the Admin has to choose it. */
  optIn: boolean;
}

const getPermissionCatalog = async (): Promise<PermissionOption[]> => {
  const { data } = await axiosInstance.get('/users/permission-catalog');
  return data.data.permissions;
};

export const useGetPermissionCatalog = (enabled = true) =>
  useQuery({
    queryKey: ['users', 'permission-catalog'],
    queryFn: getPermissionCatalog,
    staleTime: Infinity,
    enabled,
  });
