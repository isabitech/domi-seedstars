import React, { useState } from 'react';
import { Button, Card, Col, DatePicker, Input, Result, Row, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { HistoryOutlined, ReloadOutlined } from '@ant-design/icons';
import { useGetMe } from '../../hooks/Auth/useGetMe';
import { useActivityLog, type Activity } from '../../hooks/useActivityLog';
import { BranchFilter } from '../../components/loans/BranchFilter';

const { Title, Text } = Typography;

const columns: ColumnsType<Activity> = [
  { title: 'Date and Time', dataIndex: 'timestamp', render: (value: string) => new Date(value).toLocaleString('en-GB') },
  { title: 'Head Office User', key: 'user', render: (_, row) => <Text strong>{row.meta.userName}</Text> },
  {
    title: 'Branch',
    key: 'branch',
    render: (_, row) => (
      <Space>
        {row.meta.branchName || 'Head Office'}
        {row.meta.insideBranch && <Tag color="blue">Inside the branch</Tag>}
      </Space>
    ),
  },
  { title: 'Operation', key: 'operation', render: (_, row) => row.meta.operation },
  { title: 'Record', key: 'detail', render: (_, row) => row.meta.detail || '-' },
];

const Log: React.FC = () => {
  const [filters, setFilters] = useState<{ branchId?: string; search?: string; startDate?: string; endDate?: string }>({});
  const [page, setPage] = useState({ current: 1, pageSize: 20 });
  const filterBy = (changes: typeof filters) => {
    setFilters((previous) => ({ ...previous, ...changes }));
    setPage((previous) => ({ ...previous, current: 1 }));
  };
  const { data, isLoading, isFetching, error, refetch } = useActivityLog({ page: page.current, limit: page.pageSize, ...filters });

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Card>
        <Row justify="space-between" align="middle" gutter={[12, 12]}>
          <Col>
            <Title level={3} style={{ margin: 0 }}><HistoryOutlined /> Head Office Activity Log</Title>
            <Text type="secondary">Every change made by a Head Office user: who, for which branch, what and when</Text>
          </Col>
          <Col>
            <Space wrap>
              <BranchFilter value={filters.branchId} onChange={(branchId) => filterBy({ branchId })} />
              <DatePicker.RangePicker
                format="DD/MM/YYYY"
                onChange={(range) => filterBy({
                  startDate: range?.[0]?.startOf('day').toISOString(),
                  endDate: range?.[1]?.endOf('day').toISOString(),
                })}
              />
              <Input.Search
                allowClear
                placeholder="Search user, operation or record"
                style={{ width: 260 }}
                onSearch={(value) => filterBy({ search: value.trim() || undefined })}
              />
              <Button icon={<ReloadOutlined />} loading={isFetching} onClick={() => refetch()}>Refresh</Button>
            </Space>
          </Col>
        </Row>
      </Card>
      <Card>
        <Table
          rowKey="_id"
          columns={columns}
          dataSource={data?.results}
          loading={isLoading}
          locale={{ emptyText: error ? error.message : 'No activity found' }}
          scroll={{ x: 'max-content' }}
          pagination={{
            ...page,
            total: data?.pagination.total || 0,
            showSizeChanger: true,
            onChange: (current, pageSize) => setPage({ current, pageSize }),
          }}
        />
      </Card>
    </Space>
  );
};

export const ActivityLogPage: React.FC = () => {
  const { data: me } = useGetMe();
  const user = me?.data;
  if (!user) return null;
  if (user.role !== 'HO' || !user.permissions?.includes('audit:view')) {
    return <Result status="warning" title="The activity log is for Head Office users with permission to view it" />;
  }
  return <div className="page-container"><Log /></div>;
};
