import React, { useState } from 'react';
import { Button, Card, Col, Input, Row, Space, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { EyeOutlined, FileDoneOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useGetMe } from '../../hooks/Auth/useGetMe';
import { useListLoans, useLoanStats, type LoanListItem, type LoanStatus } from '../../hooks/Loans/useLoans';
import { BranchCounts, StatusCards } from '../../components/applications/StatusOverview';
import { BranchDecision } from '../../components/applications/BranchDecision';
import { DownloadButton } from '../../components/downloads/DownloadButton';
import { BranchFilter } from '../../components/loans/BranchFilter';
import { LoanStatusTag } from '../../components/loans/LoanStatusTag';
import { MonthlyDisbursements } from '../../components/loans/MonthlyDisbursements';
import { money } from '../../utils/applicationFields';
import { LOAN_EXPORT } from '../../utils/downloads';
import { LOAN_STATUS } from '../../utils/loanFields';
import { loanTypeLabel } from '../../utils/loanTypes';

const { Title, Text } = Typography;
const STATUSES = Object.keys(LOAN_STATUS) as LoanStatus[];

export const LoansPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: me } = useGetMe();
  const user = me?.data;
  const isHO = user?.role === 'HO';
  const canSubmit = !isHO && !!user?.permissions?.includes('loans:submit');

  // Filters live in the address, so "back" from an application returns to the same list.
  const [params, setParams] = useSearchParams();
  const status = STATUSES.find((item) => item === params.get('status'));
  const branchId = (isHO && params.get('branch')) || undefined;
  const search = params.get('search') || undefined;
  const page = Number(params.get('page')) || 1;
  const [pageSize, setPageSize] = useState(10);
  const setFilter = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: undefined, ...changes }).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setParams(next, { replace: true });
  };

  const { data: list, isLoading, isFetching } = useListLoans({ page, limit: pageSize, status, branchId, search });
  const { data: stats } = useLoanStats(branchId);
  const branchName = branchId ? stats?.branches[0]?.branchName : undefined;

  const columns: ColumnsType<LoanListItem> = [
    { title: 'Reference', dataIndex: 'reference', render: (value: string) => <span style={{ whiteSpace: 'nowrap' }}>{value}</span> },
    {
      title: 'Client',
      key: 'client',
      render: (_, row) => <span><Text strong>{row.borrower.fullName}</Text><br /><Text type="secondary">{row.borrower.phone}</Text></span>,
    },
    {
      title: 'Status',
      key: 'status',
      render: (_, row) => (
        <Space direction="vertical" size={2}>
          <LoanStatusTag status={row.status} />
          <BranchDecision application={row} />
          {row.status === 'rejected' && <Text type="secondary" ellipsis={{ tooltip: row.rejectionReason }} style={{ maxWidth: 200 }}>{row.rejectionReason}</Text>}
        </Space>
      ),
    },
    ...(isHO ? [{ title: 'Branch', key: 'branch', render: (_: unknown, row: LoanListItem) => row.branch?.name || '-' }] : []),
    { title: 'Loan Type', key: 'type', render: (_, row) => loanTypeLabel(row.loan.loanType) },
    { title: 'Amount Applied', key: 'amount', align: 'right', render: (_, row) => money(row.loan.amountApplied) },
    {
      title: 'Net Payable',
      dataIndex: 'netPayable',
      align: 'right',
      render: (value: number) => <Text type={value < 0 ? 'danger' : undefined}>{money(value)}</Text>,
    },
    {
      title: 'Submitted',
      key: 'submitted',
      render: (_, row) => <span>{new Date(row.submittedAt).toLocaleString()}<br /><Text type="secondary">{row.submittedBy?.name || '-'}</Text></span>,
    },
    {
      title: 'Actions',
      key: 'actions',
      fixed: 'right',
      render: (_, row) => (
        <Space>
          <Button size="small" icon={<EyeOutlined />} onClick={() => navigate(`/app/loans/${row._id}`)}>Open</Button>
          <DownloadButton spec={LOAN_EXPORT} id={row._id} size="small" />
        </Space>
      ),
    },
  ];

  return (
    <div className="page-container">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Card>
          <Row justify="space-between" align="middle" gutter={[12, 12]}>
            <Col>
              <Title level={3} style={{ margin: 0 }}><FileDoneOutlined /> Loan Processing</Title>
              <Text type="secondary">
                {isHO ? `Loan applications from ${branchName || 'all branches'}` : 'Submit loan applications and follow them until disbursement'}
              </Text>
            </Col>
            <Col>
              <Space wrap>
                {isHO && <BranchFilter value={branchId} onChange={(branch) => setFilter({ branch })} />}
                <Button icon={<ReloadOutlined />} loading={isFetching} onClick={() => queryClient.invalidateQueries({ queryKey: ['loans'] })}>Refresh</Button>
                {canSubmit && <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/app/loans/new')}>Add New Loan</Button>}
              </Space>
            </Col>
          </Row>
        </Card>

        <StatusCards statuses={STATUSES} counts={stats?.totals} selected={status} onSelect={(next) => setFilter({ status: next })} />

        <Card
          title={status ? `${LOAN_STATUS[status].label} Applications` : 'All Applications'}
          extra={(
            <Space wrap>
              <DownloadButton
                spec={LOAN_EXPORT}
                label={status ? `Download ${LOAN_STATUS[status].label}` : 'Download All'}
                filters={{ status, branchId, search }}
                fileName={[status && LOAN_STATUS[status].label, branchName].filter(Boolean).join(' ')}
              />
              {status && <Button type="link" onClick={() => setFilter({ status: undefined })}>Show all</Button>}
              <Input.Search
                allowClear
                defaultValue={search}
                placeholder="Search name, phone or reference"
                style={{ width: 260 }}
                onSearch={(value) => setFilter({ search: value.trim() || undefined })}
              />
            </Space>
          )}
        >
          <Table
            rowKey="_id"
            columns={columns}
            dataSource={list?.applications}
            loading={isLoading}
            scroll={{ x: 'max-content' }}
            pagination={{
              current: page,
              pageSize,
              total: list?.total || 0,
              showSizeChanger: true,
              onChange: (next, size) => {
                setPageSize(size);
                setFilter({ page: size === pageSize && next > 1 ? String(next) : undefined });
              },
            }}
          />
        </Card>

        <MonthlyDisbursements isHO={isHO} branchId={branchId} branchName={branchName} />

        {isHO && !branchId && (
          <BranchCounts statuses={STATUSES} rows={stats?.branches} onSelect={(branch) => setFilter({ branch })} />
        )}
      </Space>
    </div>
  );
};
