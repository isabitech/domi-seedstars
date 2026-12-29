import React, { useEffect, useState } from 'react';
import { Avatar, Image } from 'antd';
import { UserOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import axiosInstance from '../../instance/axiosInstance';

/** Shows a photograph that only signed-in, authorised users can download. */
export const SecurePhoto: React.FC<{ url: string; photoId?: string | null; size?: number }> = ({ url, photoId, size = 120 }) => {
  const { data: blob } = useQuery({
    queryKey: ['photo', photoId],
    queryFn: async () => (await axiosInstance.get(url, { responseType: 'blob' })).data as Blob,
    enabled: !!photoId,
    staleTime: Infinity,
  });
  const [src, setSrc] = useState<string>();

  useEffect(() => {
    if (!blob) {
      setSrc(undefined);
      return;
    }
    const objectUrl = URL.createObjectURL(blob);
    setSrc(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [blob]);

  if (!photoId || !src) return <Avatar shape="square" size={size} icon={<UserOutlined />} />;
  return <Image src={src} alt="Client photograph" width={size} height={size} style={{ objectFit: 'cover', borderRadius: 8 }} />;
};
