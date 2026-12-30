import React from 'react';
import { Result } from 'antd';
import { useGetMe } from '../hooks/Auth/useGetMe';

/** Pages reserved for the Head Office Admin. The API enforces the same rule. */
export const AdminGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { data } = useGetMe();
  if (!data?.data?.isAdmin) {
    return (
      <Result
        status="403"
        title="Access restricted"
        subTitle="Only the Head Office Admin can open this page."
      />
    );
  }
  return <>{children}</>;
};
