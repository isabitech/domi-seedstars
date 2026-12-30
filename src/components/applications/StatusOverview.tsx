import React from 'react';
import { Button, Card, Col, Row, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { LoanStatus } from '../../hooks/Loans/useLoans';
import { DownloadTableButton } from '../downloads/DownloadButton';
import { LOAN_STATUS } from '../../utils/loanFields';

const { Title, Text } = Typography;

interface StatusCardsProps<S extends LoanStatus> {
  statuses: S[];
  counts?: Record<S, number>;
  selected?: S;
  onSelect: (status?: S) => void;
}

/** Number of applications in each status. Click a card to filter the list; click again to clear. */
export const StatusCards = <S extends LoanStatus>({ statuses, counts, selected, onSelect }: StatusCardsProps<S>) => (
  <Row gutter={[12, 12]}>
    {statuses.map((key) => (
      <Col key={key} xs={12} md={8} lg={6}>
        <button
          type="button"
          aria-pressed={selected === key}
          onClick={() => onSelect(selected === key ? undefined : key)}
          style={{
            width: '100%', height: '100%', padding: 16, textAlign: 'left', cursor: 'pointer', borderRadius: 8,
            background: selected === key ? '#e6f4ff' : '#fff', border: `1px solid ${selected === key ? '#1677ff' : '#f0f0f0'}`,
          }}
        >
          <Text type="secondary">{LOAN_STATUS[key].label}</Text>
          <Title level={3} style={{ margin: '8px 0 0 0' }}>{counts?.[key] ?? '-'}</Title>
        </button>
      </Col>
    ))}
  </Row>
);

type BranchRow<S extends LoanStatus> = { branchId: string; branchName: string } & Record<S, number>;

/** Head Office: the same counts for every branch. */
export const BranchCounts = <S extends LoanStatus>({ statuses, rows, onSelect }: {
  statuses: S[];
  rows?: BranchRow<S>[];
  onSelect: (branchId: string) => void;
}) => {
  const columns: ColumnsType<BranchRow<S>> = [
    { title: 'Branch', dataIndex: 'branchName' },
    ...statuses.map((key) => ({
      title: LOAN_STATUS[key].label,
      dataIndex: key,
      align: 'right' as const,
      sorter: (a: BranchRow<S>, b: BranchRow<S>) => a[key] - b[key],
    })),
    {
      title: '',
      key: 'open',
      align: 'right',
      render: (_, row) => <Button size="small" onClick={() => onSelect(row.branchId)}>View Branch</Button>,
    },
  ];
  return (
    <Card
      title="Applications by Branch"
      extra={(
        <DownloadTableButton
          fileName="Applications by Branch"
          rows={rows?.map((row) => ({ Branch: row.branchName, ...Object.fromEntries(statuses.map((key) => [LOAN_STATUS[key].label, row[key]])) }))}
        />
      )}
    >
      <Table
        size="small"
        rowKey="branchId"
        columns={columns}
        dataSource={rows}
        pagination={{ pageSize: 10, hideOnSinglePage: true }}
        scroll={{ x: 800 }}
      />
    </Card>
  );
};
