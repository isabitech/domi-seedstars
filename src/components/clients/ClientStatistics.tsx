import React from 'react';
import { Alert, Card, Col, Row, Skeleton, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useGetClientStats, type ClientStats } from '../../hooks/Clients/useGetClientStats';
import { GENDER_OPTIONS, LOAN_TYPE_OPTIONS } from '../../utils/loanTypes';

const { Title, Text } = Typography;

const BAR_COLOR = '#257de0';
const NOT_RECORDED_COLOR = '#a6a6a6';
const INK = '#191919';
const INK_SECONDARY = '#666666';
const GRID = '#ececec';

interface CountRow {
  label: string;
  count: number;
  muted?: boolean;
}

const StatCard: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <Card style={{ height: '100%' }}>
    <Text type="secondary">{label}</Text>
    <Title level={3} style={{ margin: '8px 0 0 0' }}>{value.toLocaleString()}</Title>
  </Card>
);

const CountChart: React.FC<{ title: string; rows: CountRow[] }> = ({ title, rows }) => (
  <Card title={title} style={{ height: '100%' }}>
    <ResponsiveContainer width="100%" height={rows.length * 44 + 32}>
      <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 48, bottom: 0, left: 0 }}>
        <CartesianGrid horizontal={false} stroke={GRID} />
        <XAxis type="number" allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: INK_SECONDARY, fontSize: 12 }} />
        <YAxis type="category" dataKey="label" width={150} axisLine={false} tickLine={false} tick={{ fill: INK_SECONDARY, fontSize: 13 }} />
        <Tooltip cursor={{ fill: 'rgba(0,0,0,0.04)' }} formatter={(value) => [Number(value).toLocaleString(), 'Clients']} />
        <Bar dataKey="count" barSize={20} radius={[0, 4, 4, 0]} isAnimationActive={false}>
          {rows.map((row) => <Cell key={row.label} fill={row.muted ? NOT_RECORDED_COLOR : BAR_COLOR} />)}
          <LabelList dataKey="count" position="right" fill={INK} fontSize={13} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  </Card>
);

const withMissing = (rows: CountRow[], missing: number): CountRow[] =>
  missing > 0 ? [...rows, { label: 'Not recorded', count: missing, muted: true }] : rows;

type BranchRow = ClientStats['branches'][number];

const branchColumns: ColumnsType<BranchRow> = [
  { title: 'Branch', dataIndex: 'branchName', fixed: 'left' },
  { title: 'Total Clients', dataIndex: 'totalClients', align: 'right', sorter: (a, b) => a.totalClients - b.totalClients },
  ...GENDER_OPTIONS.map(({ value, label }) => ({
    title: label, key: value, align: 'right' as const, render: (_: unknown, row: BranchRow) => row.gender[value],
  })),
  ...LOAN_TYPE_OPTIONS.map(({ value, label }) => ({
    title: label, key: value, align: 'right' as const, render: (_: unknown, row: BranchRow) => row.loanTypes[value],
  })),
];

/** Client totals by gender and loan type. With showBranches, also lists every branch for Head Office. */
export const ClientStatistics: React.FC<{ branchId?: string; showBranches?: boolean }> = ({ branchId, showBranches }) => {
  const { data: stats, isLoading, isError } = useGetClientStats(branchId);

  if (isLoading) return <Card><Skeleton active /></Card>;
  if (isError || !stats) return <Alert type="error" showIcon message="Client statistics could not be loaded. Please refresh the page." />;

  const genderRows = GENDER_OPTIONS.map(({ value, label }) => ({ label, count: stats.gender[value] }));
  const loanRows = LOAN_TYPE_OPTIONS.map(({ value, label }) => ({ label, count: stats.loanTypes[value] }));

  return (
    <>
      <Row gutter={[12, 12]}>
        <Col xs={24} sm={8}><StatCard label="Total Number of Clients" value={stats.totalClients} /></Col>
        <Col xs={12} sm={8}><StatCard label="Male Clients" value={stats.gender.male} /></Col>
        <Col xs={12} sm={8}><StatCard label="Female Clients" value={stats.gender.female} /></Col>
        {loanRows.map((row) => (
          <Col key={row.label} xs={12} sm={8} lg={{ flex: '1 1 0' }}>
            <StatCard label={row.label} value={row.count} />
          </Col>
        ))}
      </Row>

      <Row gutter={[12, 12]} style={{ marginTop: 12 }}>
        <Col xs={24} lg={10}>
          <CountChart title="Clients by Gender" rows={withMissing(genderRows, stats.gender.notRecorded)} />
        </Col>
        <Col xs={24} lg={14}>
          <CountChart title="Clients by Loan Type" rows={withMissing(loanRows, stats.loanTypes.notRecorded)} />
        </Col>
      </Row>

      {showBranches && (
        <Card title="Client Statistics by Branch" style={{ marginTop: 12 }}>
          <Table
            size="small"
            columns={branchColumns}
            dataSource={stats.branches}
            rowKey="branchId"
            pagination={{ pageSize: 10, hideOnSinglePage: true }}
            scroll={{ x: 1000 }}
          />
        </Card>
      )}
    </>
  );
};
