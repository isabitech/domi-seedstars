import React, { useState } from 'react';
import { App, Button, Card, Col, Input, Row, Select, Space, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SwapOutlined, UndoOutlined } from '@ant-design/icons';
import { toast } from 'sonner';
import { useGetMe } from '../../hooks/Auth/useGetMe';
import { useDeleteRegClient, useListRegClients, useReturnRegClient, type RegClient } from '../../hooks/RegClients/useRegClients';
import { useConfirmDelete } from '../../hooks/useConfirmDelete';
import { DownloadButton } from '../../components/downloads/DownloadButton';
import { BranchFilter } from '../../components/loans/BranchFilter';
import { BalanceText } from '../../components/reg-clients/BalanceText';
import { RegClientForm } from '../../components/reg-clients/RegClientForm';
import { money } from '../../utils/applicationFields';
import { MOVE_REASON_OPTIONS, moveReasonLabel } from '../../utils/clientFields';
import { REG_CLIENT_EXPORT } from '../../utils/downloads';

const { Title, Text } = Typography;

export const RegClientsPage: React.FC = () => {
  const { modal } = App.useApp();
  const confirmDelete = useConfirmDelete();
  const { data: me } = useGetMe();
  const user = me?.data;
  const isHO = user?.role === 'HO';
  const canManage = !isHO && !!user?.permissions?.includes('reg-clients:manage');

  const [filters, setFilters] = useState<{ branchId?: string; reason?: string; search?: string }>({});
  const [page, setPage] = useState({ current: 1, pageSize: 10 });
  const [editing, setEditing] = useState<RegClient | 'new' | null>(null);
  const filterBy = (changes: typeof filters) => {
    setFilters((previous) => ({ ...previous, ...changes }));
    setPage((previous) => ({ ...previous, current: 1 }));
  };

  const { data, isLoading, isFetching, refetch } = useListRegClients({ page: page.current, limit: page.pageSize, ...filters });
  const remove = useDeleteRegClient();
  const giveBack = useReturnRegClient();
  const totals = data?.totals;

  const run = async (action: () => Promise<unknown>, done: string) => {
    try {
      await action();
      toast.success(done);
      if (data?.clients.length === 1) setPage((previous) => ({ ...previous, current: 1 }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'The action could not be completed');
    }
  };

  const confirmReturn = (client: RegClient) => modal.confirm({
    title: `Return ${client.clientName} to Loan Clients?`,
    content: 'The original loan client record becomes active again. This Reg Clients record goes to the Recycle Bin.',
    okText: 'Yes, Return',
    onOk: () => run(() => giveBack.mutateAsync(client._id), `${client.clientName} returned to Loan Clients`),
  });

  const columns: ColumnsType<RegClient> = [
    { title: 'S/N', key: 'sn', width: 60, render: (_, __, index) => (page.current - 1) * page.pageSize + index + 1 },
    { title: 'Client Full Name', dataIndex: 'clientName', render: (name: string) => <Text strong>{name}</Text> },
    { title: 'Client Phone Number', dataIndex: 'phone' },
    { title: 'Client Address', dataIndex: 'residentialAddress' },
    { title: 'Guarantor Full Name', dataIndex: 'guarantorName' },
    { title: 'Guarantor Phone Number', dataIndex: 'guarantorPhone' },
    { title: 'Guarantor Address', dataIndex: 'guarantorAddress' },
    { title: 'Reason for Moving', dataIndex: 'reason', render: moveReasonLabel },
    { title: 'BO in Charge', dataIndex: 'boInCharge' },
    { title: 'BM in Charge', dataIndex: 'bmInCharge' },
    ...(isHO ? [{ title: 'Branch', key: 'branch', render: (_: unknown, client: RegClient) => client.branch?.name || '-' }] : []),
    { title: 'Date Moved', dataIndex: 'createdAt', render: (value: string) => new Date(value).toLocaleDateString('en-GB') },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, client) => (
        <Space>
          <DownloadButton spec={REG_CLIENT_EXPORT} id={client._id} size="small" />
          {canManage && <Button size="small" icon={<EditOutlined />} onClick={() => setEditing(client)}>Edit</Button>}
          {canManage && client.sourceClient && <Button size="small" icon={<UndoOutlined />} onClick={() => confirmReturn(client)}>Return</Button>}
          {canManage && (
            <Button
              size="small"
              danger
              icon={<DeleteOutlined />}
              onClick={() => confirmDelete(client.clientName, () => run(() => remove.mutateAsync(client._id), `${client.clientName} moved to the Recycle Bin`))}
            >
              Delete
            </Button>
          )}
        </Space>
      ),
    },
    { title: 'Savings Amount', dataIndex: 'savingsAmount', align: 'right', render: money },
    { title: 'Loan Amount', dataIndex: 'loanAmount', align: 'right', render: money },
    // Last on purpose: the client asked for the balance at the end of each row.
    { title: 'Balance', dataIndex: 'balance', align: 'right', fixed: 'right', render: (value: number) => <BalanceText balance={value} /> },
  ];

  const summary = () => totals && !!data?.total && (
    <Table.Summary>
      <Table.Summary.Row style={{ background: '#fafafa' }}>
        <Table.Summary.Cell index={0} colSpan={columns.length - 3}>
          <Text strong>Total for {data.total} {data.total === 1 ? 'client' : 'clients'}</Text>
        </Table.Summary.Cell>
        <Table.Summary.Cell index={columns.length - 3} align="right"><Text strong>{money(totals.savings)}</Text></Table.Summary.Cell>
        <Table.Summary.Cell index={columns.length - 2} align="right"><Text strong>{money(totals.loan)}</Text></Table.Summary.Cell>
        <Table.Summary.Cell index={columns.length - 1} align="right"><Text strong>{money(totals.grossOutstanding)}</Text></Table.Summary.Cell>
      </Table.Summary.Row>
    </Table.Summary>
  );

  const figures: [string, number | undefined, string?][] = [
    ['Total Savings Amount', totals?.savings],
    ['Total Loan Amount', totals?.loan],
    ['Gross Outstanding Balance', totals?.grossOutstanding, 'Total loan minus total savings'],
    ['Owed by Clients', totals?.owedByClients, 'Clients whose loan is higher'],
    ['Payable to Clients', totals?.payableToClients, 'Clients whose savings are higher'],
  ];

  return (
    <div className="page-container">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Card>
          <Row justify="space-between" align="middle" gutter={[12, 12]}>
            <Col>
              <Title level={3} style={{ margin: 0 }}><SwapOutlined /> Moved to Reg Clients</Title>
              <Text type="secondary">
                {isHO ? 'Clients moved to Reg by the branches, with what they owe or are owed' : 'To move an existing client, use "Move to Reg" in Client Information'}
              </Text>
            </Col>
            <Col>
              <Space wrap>
                {isHO && <BranchFilter value={filters.branchId} onChange={(branchId) => filterBy({ branchId })} />}
                <Button icon={<ReloadOutlined />} loading={isFetching} onClick={() => refetch()}>Refresh</Button>
                {canManage && <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing('new')}>Add Reg Client</Button>}
              </Space>
            </Col>
          </Row>
        </Card>

        <Card
          title="Reg Clients"
          extra={(
            <Space wrap>
              <Select
                allowClear
                placeholder="All reasons"
                aria-label="Filter by reason"
                style={{ width: 170 }}
                options={MOVE_REASON_OPTIONS}
                onChange={(reason?: string) => filterBy({ reason })}
              />
              <Input.Search
                allowClear
                placeholder="Search name or phone"
                style={{ width: 220 }}
                onSearch={(value) => filterBy({ search: value.trim() || undefined })}
              />
              <DownloadButton spec={REG_CLIENT_EXPORT} label="Download All" filters={filters} />
            </Space>
          )}
        >
          <Table
            rowKey="_id"
            columns={columns}
            dataSource={data?.clients}
            loading={isLoading}
            summary={summary}
            scroll={{ x: 'max-content' }}
            pagination={{
              ...page,
              total: data?.total || 0,
              showSizeChanger: true,
              onChange: (current, pageSize) => setPage({ current, pageSize }),
            }}
          />
          <Row gutter={[12, 12]} style={{ marginTop: 16 }}>
            {figures.map(([label, value, note]) => (
              <Col key={label} xs={24} sm={12} lg={8}>
                <Card size="small" style={{ height: '100%' }}>
                  <Text type="secondary">{label}</Text>
                  <Title level={4} style={{ margin: '4px 0 0 0' }}>{value === undefined ? '-' : money(value)}</Title>
                  {note && <Text type="secondary">{note}</Text>}
                </Card>
              </Col>
            ))}
          </Row>
        </Card>
      </Space>

      {editing && (
        <RegClientForm
          title={editing === 'new' ? 'Add Reg Client' : `Edit ${editing.clientName}`}
          okText={editing === 'new' ? 'Add Client' : 'Save Changes'}
          initial={editing === 'new' ? undefined : editing}
          id={editing === 'new' ? undefined : editing._id}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
};
