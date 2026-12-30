import React, { useState } from 'react';
import { Button, Card, Col, DatePicker, Input, Result, Row, Space, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { EyeOutlined, FileTextOutlined, ReloadOutlined } from '@ant-design/icons';
import { useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useGetMe } from '../../hooks/Auth/useGetMe';
import { useDisbursementRoll, useMonthlyLoans, type Disbursement, type MonthlyBranchTotal } from '../../hooks/Loans/useLoans';
import { BranchFilter } from '../../components/loans/BranchFilter';
import { DisbursementTrend } from '../../components/loans/DisbursementTrend';
import { DownloadButton, DownloadTableButton } from '../../components/downloads/DownloadButton';
import { LOAN_EXPORT, monthlyRows } from '../../utils/downloads';
import { money, showDay } from '../../utils/applicationFields';
import { loanTypeLabel } from '../../utils/loanTypes';

const { Title, Text } = Typography;
const ROLL_EXPORT = { ...LOAN_EXPORT, title: 'Disbursement Roll' };

const Roll: React.FC<{ isHO: boolean }> = ({ isHO }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Filters live in the address, so "back" from a loan returns to the same roll.
  const [params, setParams] = useSearchParams();
  const chosen = params.get('month') || '';
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(chosen) ? chosen : dayjs().format('YYYY-MM');
  const branchId = (isHO && params.get('branch')) || undefined;
  const search = params.get('search') || undefined;
  const page = Number(params.get('page')) || 1;
  const [pageSize, setPageSize] = useState(10);
  const setFilter = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: undefined, ...changes }).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setParams(next, { replace: true });
  };

  const { data: totals } = useMonthlyLoans(month, branchId);
  const { data: roll, isLoading, isFetching } = useDisbursementRoll({ month, page, limit: pageSize, branchId, search });
  const monthName = dayjs(`${month}-01`).format('MMMM YYYY');
  const branchName = branchId ? totals?.branches[0]?.branchName : undefined;

  const cards = [
    [isHO && !branchId ? 'Company Total Disbursed' : 'Total Disbursed', totals && money(totals.amount)],
    ['Net Paid to Clients', totals && money(totals.net)],
    ['Loans Disbursed', totals?.count],
    ['Average Loan', totals && money(totals.count ? totals.amount / totals.count : 0)],
  ];

  const columns: ColumnsType<Disbursement> = [
    { title: 'S/N', key: 'sn', width: 60, render: (_, __, index) => (page - 1) * pageSize + index + 1 },
    { title: 'Date', dataIndex: 'disbursementDate', render: showDay },
    { title: 'Reference', dataIndex: 'reference', render: (value: string) => <span style={{ whiteSpace: 'nowrap' }}>{value}</span> },
    {
      title: 'Client',
      key: 'client',
      render: (_, row) => <span><Text strong>{row.borrower.fullName}</Text><br /><Text type="secondary">{row.borrower.phone}</Text></span>,
    },
    ...(isHO ? [{ title: 'Branch', key: 'branch', render: (_: unknown, row: Disbursement) => row.branch?.name || '-' }] : []),
    { title: 'Loan Type', key: 'type', render: (_, row) => loanTypeLabel(row.loan.loanType) },
    { title: 'Loan Amount', key: 'amount', align: 'right', render: (_, row) => money(row.loan.amountApplied) },
    { title: 'Deductions', dataIndex: 'totalDeductions', align: 'right', render: money },
    { title: 'Net Payable', dataIndex: 'netPayable', align: 'right', render: (value: number) => <Text type={value < 0 ? 'danger' : undefined}>{money(value)}</Text> },
    { title: 'Confirmed By', key: 'by', render: (_, row) => row.disbursedBy?.name || '-' },
    {
      title: 'Loan Record',
      key: 'open',
      fixed: 'right',
      render: (_, row) => (
        <Space>
          <Button size="small" icon={<EyeOutlined />} onClick={() => navigate(`/app/loans/${row._id}`)}>Open</Button>
          <DownloadButton spec={LOAN_EXPORT} id={row._id} size="small" />
        </Space>
      ),
    },
  ];

  const branchColumns: ColumnsType<MonthlyBranchTotal> = [
    { title: 'Branch', dataIndex: 'branchName', sorter: (a, b) => a.branchName.localeCompare(b.branchName) },
    { title: 'Loans Disbursed', dataIndex: 'count', align: 'right', sorter: (a, b) => a.count - b.count },
    { title: 'Loan Amount', dataIndex: 'amount', align: 'right', render: money, sorter: (a, b) => a.amount - b.amount, defaultSortOrder: 'descend' },
    { title: 'Net Paid to Clients', dataIndex: 'net', align: 'right', render: money, sorter: (a, b) => a.net - b.net },
    {
      title: 'Share of Company',
      key: 'share',
      align: 'right',
      render: (_, row) => `${(totals?.amount ? (row.amount / totals.amount) * 100 : 0).toFixed(1)}%`,
    },
    {
      title: '',
      key: 'open',
      align: 'right',
      render: (_, row) => <Button size="small" onClick={() => setFilter({ branch: row.branchId })}>View Branch</Button>,
    },
  ];

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Card>
        <Row justify="space-between" align="middle" gutter={[12, 12]}>
          <Col>
            <Title level={3} style={{ margin: 0 }}><FileTextOutlined /> Disbursement Roll</Title>
            <Text type="secondary">
              {isHO ? `Loans disbursed by ${branchName || 'all branches'} in ${monthName}` : `Loans disbursed by your branch in ${monthName}`}
            </Text>
          </Col>
          <Col>
            <Space wrap>
              {isHO && <BranchFilter value={branchId} onChange={(branch) => setFilter({ branch })} />}
              <DatePicker
                picker="month"
                aria-label="Select month"
                format="MMMM YYYY"
                value={dayjs(`${month}-01`)}
                allowClear={false}
                disabledDate={(day) => day.isAfter(dayjs(), 'month')}
                onChange={(value) => value && setFilter({ month: value.format('YYYY-MM') })}
              />
              <Button icon={<ReloadOutlined />} loading={isFetching} onClick={() => queryClient.invalidateQueries({ queryKey: ['loans'] })}>Refresh</Button>
            </Space>
          </Col>
        </Row>
      </Card>

      <Row gutter={[12, 12]}>
        {cards.map(([label, value]) => (
          <Col key={label} xs={24} sm={12} xl={6}>
            <Card style={{ height: '100%' }}>
              <Text type="secondary">{label}</Text>
              <Title level={4} style={{ margin: '8px 0 0 0' }}>{value ?? '-'}</Title>
            </Card>
          </Col>
        ))}
      </Row>

      <Card
        title={`Disbursements, ${monthName}`}
        extra={(
          <Space wrap>
            <DownloadButton
              spec={ROLL_EXPORT}
              label="Download Roll"
              filters={{ month, branchId, search }}
              fileName={`${month} ${branchName || ''}`}
            />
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
          dataSource={roll?.disbursements}
          loading={isLoading}
          scroll={{ x: 'max-content' }}
          locale={{ emptyText: search ? 'No disbursement matches this search' : `No loans were disbursed in ${monthName}` }}
          pagination={{
            current: page,
            pageSize,
            total: roll?.total || 0,
            showSizeChanger: true,
            onChange: (next, size) => {
              setPageSize(size);
              setFilter({ page: size === pageSize && next > 1 ? String(next) : undefined });
            },
          }}
        />
      </Card>

      {isHO && !branchId && (
        <Card
          title={`Branch Performance, ${monthName}`}
          extra={<DownloadTableButton fileName={`Branch Performance ${month}`} rows={totals && monthlyRows(totals)} />}
        >
          <Table
            size="small"
            rowKey="branchId"
            columns={branchColumns}
            dataSource={totals?.branches}
            pagination={{ pageSize: 10, hideOnSinglePage: true }}
            scroll={{ x: 800 }}
          />
        </Card>
      )}

      <DisbursementTrend month={month} branchId={branchId} />
    </Space>
  );
};

export const DisbursementRollPage: React.FC = () => {
  const { data: me } = useGetMe();
  const user = me?.data;
  if (!user) return null;
  if (!user.permissions?.includes('loans:view')) {
    return <Result status="warning" title="You do not have permission to view the Disbursement Roll" />;
  }
  return <div className="page-container"><Roll isHO={user.role === 'HO'} /></div>;
};
