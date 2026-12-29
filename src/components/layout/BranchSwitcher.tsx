import React from 'react';
import { Select } from 'antd';
import { useGetMe } from '../../hooks/Auth/useGetMe';
import { useListBranches } from '../../hooks/Branches/useListBranches';
import { switchBranch } from '../../utils/activeBranch';

const HEAD_OFFICE = 'head-office';

const Switcher: React.FC<{
  value: string;
  options: { label: string; value: string }[];
  loading?: boolean;
}> = ({ value, options, loading }) => (
  <Select
    aria-label="Switch branch"
    showSearch
    optionFilterProp="label"
    value={value}
    loading={loading}
    options={options}
    onChange={(next) => switchBranch(next === HEAD_OFFICE ? null : next)}
    style={{ width: window.innerWidth <= 768 ? 140 : 200 }}
  />
);

const HeadOfficeSwitcher: React.FC<{ value: string }> = ({ value }) => {
  const { data, isLoading } = useListBranches({ page: 1, limit: 100 });
  const branches = data?.data?.branches || [];
  return (
    <Switcher
      value={value}
      loading={isLoading}
      options={[
        { label: 'Head Office', value: HEAD_OFFICE },
        ...branches.map((branch) => ({ label: branch.name, value: branch._id })),
      ]}
    />
  );
};

/** Head Office accounts can enter any branch; Branch Users can move between their assigned branches. */
export const BranchSwitcher: React.FC = () => {
  const { data } = useGetMe();
  const user = data?.data;
  if (!user) return null;

  if (user.accountRole === 'HO' || user.accountRole === 'admin') {
    return <HeadOfficeSwitcher value={user.inBranchWorkspace ? user.branchId : HEAD_OFFICE} />;
  }
  if ((user.branches?.length || 0) < 2) return null;
  return (
    <Switcher
      value={user.branchId}
      options={user.branches!.map((branch) => ({ label: branch.name, value: branch._id }))}
    />
  );
};
