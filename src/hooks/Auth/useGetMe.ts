import { useQuery } from '@tanstack/react-query';
import axiosInstance from '../../instance/axiosInstance';
import { ACCESS_TOKEN_KEYWORD } from '../../utils/constants';


export interface GetMeResponse {
  success: boolean
  data: User
  message: string
  timestamp: string
}

export interface User {
  id: string
  name?: string
  username: string
  email: string
  /** The view to show: 'BR' while working inside a branch, 'HO' at Head Office. */
  role: 'HO' | 'BR' | 'admin'
  /** The real account type, whatever branch is open. */
  accountRole?: 'HO' | 'BR' | 'admin'
  isAdmin?: boolean
  inBranchWorkspace?: boolean
  branches?: { _id: string; name: string; code: string }[]
  branchId: string
  branchName: string
  permissions?: string[] | null
  lastLogin: string
  isFirstLogin: boolean
  status?: 'active' | 'inactive'
  _id?: string
  branch?: any
}




const getCurrentUser = async (): Promise<GetMeResponse> => {
  const { data } = await axiosInstance.get('/auth/me');
  return data;
};

export const useGetMe = () => {
  return useQuery({
    queryKey: ['currentUser'],
    queryFn: getCurrentUser,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: false,
    enabled: !!sessionStorage.getItem(ACCESS_TOKEN_KEYWORD),
  });
};
