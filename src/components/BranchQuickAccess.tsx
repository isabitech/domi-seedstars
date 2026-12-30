import React, { useState } from 'react';
import { Button, Card, Empty, Input, Space } from 'antd';
import { BankOutlined } from '@ant-design/icons';
import { useListBranches } from '../hooks/Branches/useListBranches';
import { switchBranch } from '../utils/activeBranch';

/** Head Office dashboard: open any branch and work in it, without logging out. */
export const BranchQuickAccess: React.FC = () => {
  const { data } = useListBranches({ page: 1, limit: 100 });
  const [search, setSearch] = useState('');
  const branches = (data?.data?.branches || []).filter((branch) => branch.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <Card
      title="Open a Branch"
      extra={<Input allowClear placeholder="Find a branch" aria-label="Find a branch" onChange={(event) => setSearch(event.target.value.trim())} />}
    >
      {branches.length ? (
        <Space wrap>
          {branches.map((branch) => (
            <Button key={branch._id} icon={<BankOutlined />} onClick={() => switchBranch(branch._id)}>{branch.name}</Button>
          ))}
        </Space>
      ) : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No branch found" />}
    </Card>
  );
};
