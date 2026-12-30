import React, { useState } from 'react';
import { App, Button, Card, Col, Descriptions, Input, Row, Select, Space, Table, Tabs, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, ReloadOutlined, UndoOutlined } from '@ant-design/icons';
import { toast } from 'sonner';
import { useGetMe } from '../../hooks/Auth/useGetMe';
import { useListBranches } from '../../hooks/Branches/useListBranches';
import {
  useListDeleted, usePurgeRecord, useRecycleBinCounts, useRestoreRecord,
  type DeletedRecord, type RecycleBinType,
} from '../../hooks/RecycleBin/useRecycleBin';
import { DownloadButton } from '../../components/downloads/DownloadButton';
import { money, showDay } from '../../utils/applicationFields';
import { ajoTypeLabel, moveReasonLabel } from '../../utils/clientFields';
import { DELETED_EXPORTS } from '../../utils/downloads';
import { genderLabel, loanTypeLabel } from '../../utils/loanTypes';

const { Title, Text } = Typography;

const date = (value: unknown) => (value ? new Date(value as string).toLocaleDateString() : '');
const DETAILS: Record<RecycleBinType, [label: string, field: string, format?: (value: unknown) => string][]> = {
  loan: [
    ['Union', 'union'],
    ['Gender', 'gender', (value) => genderLabel(value as string)],
    ['Client Address', 'clientAddress'],
    ['Loan Type', 'loanType', (value) => loanTypeLabel(value as string)],
    ['Disbursement Date', 'disbursementDate', date],
    ['Due Date', 'dueDate', date],
    ['Guarantor', 'guarantorName'],
    ['Guarantor Phone', 'guarantorPhone'],
    ['Guarantor Address', 'guarantorAddress'],
    ['Partner/Referrer', 'partnerReferrerName'],
    ['Partner/Referrer Phone', 'partnerReferrerPhone'],
    ['BO in Charge', 'boInCharge'],
    ['BM in Charge', 'bmInCharge'],
  ],
  ajo: [
    ['Residential Address', 'residentialAddress'],
    ['Average Contribution', 'averageContribution', (value) => `₦${Number(value).toLocaleString()}`],
    ['Next of Kin', 'nextOfKinName'],
    ['Next-of-Kin Phone', 'nextOfKinPhone'],
    ['Next-of-Kin Address', 'nextOfKinAddress'],
    ['Type of Ajo', 'ajoType', ajoTypeLabel],
    ['Date Joined', 'joiningDate', (value) => showDay(value as string)],
    ['BO in Charge', 'boInCharge'],
    ['BM in Charge', 'bmInCharge'],
  ],
  reg: [
    ['Client Address', 'residentialAddress'],
    ['Guarantor', 'guarantorName'],
    ['Guarantor Phone', 'guarantorPhone'],
    ['Guarantor Address', 'guarantorAddress'],
    ['Reason for Moving', 'reason', moveReasonLabel],
    ['Savings Amount', 'savingsAmount', (value) => money(Number(value))],
    ['Loan Amount', 'loanAmount', (value) => money(Number(value))],
    ['BO in Charge', 'boInCharge'],
    ['BM in Charge', 'bmInCharge'],
  ],
};

const HeadOfficeBranchFilter: React.FC<{ value?: string; onChange: (value?: string) => void }> = ({ value, onChange }) => {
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

export const RecycleBinPage: React.FC = () => {
  const { modal } = App.useApp();
  const { data: me } = useGetMe();
  const user = me?.data;
  const isHO = user?.role === 'HO';
  const canRestore = !!user?.permissions?.includes('recycle-bin:restore');
  const canPurge = !!user?.permissions?.includes('recycle-bin:purge');

  const [type, setType] = useState<RecycleBinType>('loan');
  const [branchId, setBranchId] = useState<string>();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState({ current: 1, pageSize: 10 });
  const firstPage = () => setPage((prev) => ({ ...prev, current: 1 }));

  const { data, isLoading, isFetching, refetch } = useListDeleted(type, {
    page: page.current, limit: page.pageSize, branchId, search: search || undefined,
  });
  const { data: counts } = useRecycleBinCounts(branchId);
  const restore = useRestoreRecord();
  const purge = usePurgeRecord();

  const run = async (action: typeof restore, record: DeletedRecord, done: string) => {
    try {
      await action.mutateAsync({ type, id: record._id });
      toast.success(done);
      if (data?.records.length === 1) firstPage();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'The action could not be completed');
    }
  };

  const confirmRestore = (record: DeletedRecord) => modal.confirm({
    title: `Restore ${record.clientName}?`,
    content: `The record will return to ${{ loan: 'Client Information', ajo: 'Ajo Client Information', reg: 'Moved to Reg Clients' }[type]} in ${record.branch?.name || 'its branch'}.`,
    okText: 'Restore',
    onOk: () => run(restore, record, `${record.clientName} restored`),
  });

  const confirmPurge = (record: DeletedRecord) => modal.confirm({
    title: `Permanently delete ${record.clientName}?`,
    content: `All information about this client will be erased${type === 'reg' ? ', including the original loan client record' : ''}. This cannot be undone.`,
    okText: 'Delete Permanently',
    okButtonProps: { danger: true },
    onOk: () => run(purge, record, `${record.clientName} permanently deleted`),
  });

  const columns: ColumnsType<DeletedRecord> = [
    { title: 'Client Name', dataIndex: 'clientName', render: (name: string) => <Text strong>{name}</Text> },
    { title: 'Phone Number', dataIndex: 'phone' },
    ...(isHO ? [{ title: 'Branch', key: 'branch', render: (_: unknown, record: DeletedRecord) => record.branch?.name || 'Branch no longer exists' }] : []),
    { title: 'Deleted On', dataIndex: 'deletedAt', render: (value: string) => new Date(value).toLocaleString() },
    { title: 'Deleted By', key: 'deletedBy', render: (_, record) => record.deletedBy?.name || '-' },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: unknown, record: DeletedRecord) => (
        <Space>
          <DownloadButton spec={DELETED_EXPORTS[type]} id={record._id} size="small" />
          {canRestore && <Button size="small" icon={<UndoOutlined />} onClick={() => confirmRestore(record)}>Restore</Button>}
          {canPurge && <Button size="small" danger icon={<DeleteOutlined />} onClick={() => confirmPurge(record)}>Delete Permanently</Button>}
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
              <Title level={3} style={{ margin: 0 }}><DeleteOutlined /> Recycle Bin</Title>
              <Text type="secondary">{isHO ? 'Deleted client records from all branches' : 'Deleted client records from your branch'}</Text>
            </Col>
            <Col>
              <Space wrap>
                {isHO && <HeadOfficeBranchFilter value={branchId} onChange={(value) => { setBranchId(value); firstPage(); }} />}
                <Input.Search
                  allowClear
                  placeholder="Search name or phone"
                  style={{ width: 220 }}
                  onSearch={(value) => { setSearch(value.trim()); firstPage(); }}
                />
                <Button icon={<ReloadOutlined />} loading={isFetching} onClick={() => refetch()}>Refresh</Button>
              </Space>
            </Col>
          </Row>
        </Card>

        <Card>
          <Tabs
            activeKey={type}
            tabBarExtraContent={<DownloadButton spec={DELETED_EXPORTS[type]} label="Download All" filters={{ branchId, search: search || undefined }} />}
            onChange={(key) => { setType(key as RecycleBinType); firstPage(); }}
            items={[
              { key: 'loan', label: `Loan Clients (${counts?.loan ?? 0})` },
              { key: 'ajo', label: `Ajo Clients (${counts?.ajo ?? 0})` },
              { key: 'reg', label: `Reg Clients (${counts?.reg ?? 0})` },
            ]}
          />
          <Table
            rowKey="_id"
            columns={columns}
            dataSource={data?.records}
            loading={isLoading}
            locale={{ emptyText: search ? 'No deleted records match your search' : 'No deleted records' }}
            scroll={{ x: 900 }}
            expandable={{
              expandedRowRender: (record) => (
                <Descriptions size="small" column={{ xs: 1, sm: 2, lg: 3 }}>
                  {DETAILS[type].map(([label, field, format]) => (
                    <Descriptions.Item key={field} label={label}>
                      {(format ? format(record[field]) : String(record[field] ?? '')) || '-'}
                    </Descriptions.Item>
                  ))}
                </Descriptions>
              ),
            }}
            pagination={{
              ...page,
              total: data?.total || 0,
              showSizeChanger: true,
              onChange: (current, pageSize) => setPage({ current, pageSize }),
            }}
          />
        </Card>
      </Space>
    </div>
  );
};
