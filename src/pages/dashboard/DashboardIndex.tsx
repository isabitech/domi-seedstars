import React from 'react';
import { Navigate } from 'react-router-dom';
import { useGetMe } from '../../hooks/Auth/useGetMe';
import { HeadOfficeDashboard } from './HeadOfficeDashboard';

/** /app/dashboard: Head Office view, or the branch dashboard while working inside a branch. */
export const DashboardIndex: React.FC = () => {
  const { data } = useGetMe();
  if (data?.data?.role === 'BR') return <Navigate to="/app/dashboard/branch" replace />;
  return <HeadOfficeDashboard />;
};
