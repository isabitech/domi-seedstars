import React, { useState } from 'react';
import { Card, Col, DatePicker, Row, Space, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { useMonthlyLoans, type MonthlyBranchTotal } from '../../hooks/Loans/useLoans';
import { DownloadTableButton } from '../downloads/DownloadButton';
import { monthlyRows } from '../../utils/downloads';
import { money } from '../../utils/applicationFields';

const { Title, Text } = Typography;

const columns: ColumnsType<MonthlyBranchTotal> = [
  { title: 'Branch', dataIndex: 'branchName' },
  { title: 'Successful Loans', dataIndex: 'count', align: 'right', sorter: (a, b) => a.count - b.count },
  { title: 'Loan Amount', dataIndex: 'amount', align: 'right', render: money, sorter: (a, b) => a.amount - b.amount },
  { title: 'Net Paid to Clients', dataIndex: 'net', align: 'right', render: money, sorter: (a, b) => a.net - b.net },
];

/** Successful loans only, by the date on which the money was paid out. */
export const MonthlyDisbursements: React.FC<{ isHO: boolean; branchId?: string; branchName?: string }> = ({ isHO, branchId, branchName }) => {
  const [month, setMonth] = useState(dayjs());
  const { data, isLoading } = useMonthlyLoans(month.format('YYYY-MM'), branchId);
  const figures = [
    ['Total Loan Amount Disbursed', data && money(data.amount)],
    ['Net Paid to Clients', data && money(data.net)],
    ['Successful Loans', data?.count],
  ];

  return (
    <Card
      title={`Monthly Disbursements${isHO ? `: ${branchName || 'All Branches'}` : ''}`}
      extra={(
        <Space wrap>
          <DownloadTableButton fileName={`Monthly Disbursements ${month.format('YYYY-MM')} ${branchName || ''}`} rows={data && monthlyRows(data)} />
          <DatePicker
            picker="month"
            aria-label="Select month"
            format="MMMM YYYY"
            value={month}
            allowClear={false}
            disabledDate={(day) => day.isAfter(dayjs(), 'month')}
            onChange={(value) => value && setMonth(value)}
          />
        </Space>
      )}
    >
      <Row gutter={[16, 16]}>
        {figures.map(([label, value]) => (
          <Col key={label} xs={24} sm={8}>
            <Text type="secondary">{label}</Text>
            <Title level={4} style={{ margin: '4px 0 0 0' }}>{value ?? '-'}</Title>
          </Col>
        ))}
      </Row>
      {isHO && !branchId && (
        <Table
          size="small"
          rowKey="branchId"
          style={{ marginTop: 16 }}
          columns={columns}
          dataSource={data?.branches}
          loading={isLoading}
          pagination={{ pageSize: 10, hideOnSinglePage: true }}
          scroll={{ x: 600 }}
        />
      )}
    </Card>
  );
};
