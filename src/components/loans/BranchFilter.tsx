import React from 'react';
import { Select } from 'antd';
import { useListBranches } from '../../hooks/Branches/useListBranches';

/** Head Office: all branches together, or one of them. */
export const BranchFilter: React.FC<{ value?: string; onChange: (id?: string) => void }> = ({ value, onChange }) => {
  const { data } = useListBranches({ page: 1, limit: 100 });
  return (
    <Select
      aria-label="Filter by branch"
      showSearch
      optionFilterProp="label"
      style={{ minWidth: 200 }}
      value={value || 'all'}
      onChange={(next) => onChange(next === 'all' ? undefined : next)}
      options={[
        { value: 'all', label: 'All Branches' },
        ...(data?.data?.branches || []).map((branch) => ({ value: branch._id, label: branch.name })),
      ]}
    />
  );
};
