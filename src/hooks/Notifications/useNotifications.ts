import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axiosInstance from '../../instance/axiosInstance';

export interface AppNotification {
  _id: string;
  title: string;
  message: string;
  link: string;
  branch: string;
  readAt: string | null;
  createdAt: string;
}

// Checked once a minute, and only while the page is visible.
export const useNotifications = () =>
  useQuery({
    queryKey: ['notifications'],
    queryFn: async (): Promise<{ notifications: AppNotification[]; unread: number }> =>
      (await axiosInstance.get('/notifications')).data.data,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
    refetchOnWindowFocus: true,
  });

export const useMarkNotificationsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id?: string) => axiosInstance.post('/notifications/read', id ? { id } : {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
};
