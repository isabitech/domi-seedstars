import React, { useState } from 'react';
import { Button, Card, Col, Descriptions, Drawer, Form, Input, InputNumber, Modal, Popconfirm, Row, Select, Space, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, EditOutlined, EyeOutlined, PlusOutlined, ReloadOutlined, TeamOutlined } from '@ant-design/icons';
import { toast } from 'sonner';
import { useGetMe } from '../../hooks/Auth/useGetMe';
import {
  useDeleteAjoClient, useGetAjoClientStats, useListAjoClients, useSaveAjoClient,
  type AjoClient, type AjoClientInput, type AjoClientStats,
} from '../../hooks/AjoClients/useAjoClients';
import { PhotoInput } from '../../components/photo/PhotoInput';
import { SecurePhoto } from '../../components/photo/SecurePhoto';

const { Title, Text } = Typography;

const money = (value: number) => `₦${value.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
const required = (label: string) => [{ required: true, whitespace: true, message: `${label} is required` }];
const phoneRules = (label: string) => [
  ...required(label),
  { pattern: /^[0-9+\-\s()]{7,20}$/, message: 'Enter a valid phone number' },
];

const ClientPhoto: React.FC<{ client: AjoClient; size: number }> = ({ client, size }) => (
  <SecurePhoto url={`/ajo-clients/${client._id}/photo`} photoId={client.photo} size={size} />
);

export const AjoClientsPage: React.FC = () => {
  const { data: me } = useGetMe();
  const user = me?.data;
  const isHO = user?.role === 'HO';
  const canManage = !isHO && !!user?.permissions?.includes('ajo-clients:manage');

  const [branchId, setBranchId] = useState<string>();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState({ current: 1, pageSize: 10 });
  const [viewing, setViewing] = useState<AjoClient | null>(null);
  const [editing, setEditing] = useState<AjoClient | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form] = Form.useForm<AjoClientInput>();

  const { data: list, isLoading, isFetching, refetch } = useListAjoClients({
    page: page.current, limit: page.pageSize, branchId, search: search || undefined,
  });
  const { data: stats, refetch: refetchStats } = useGetAjoClientStats();
  const save = useSaveAjoClient();
  const remove = useDeleteAjoClient();

  const selectedBranch = stats?.branches.find((branch) => branch.branchId === branchId);

  const selectBranch = (id?: string) => {
    setBranchId(id);
    setPage((prev) => ({ ...prev, current: 1 }));
  };

  const openForm = (client: AjoClient | null) => {
    form.resetFields();
    if (client) {
      const { clientName, phone, residentialAddress, averageContribution, nextOfKinName, nextOfKinPhone, nextOfKinAddress } = client;
      form.setFieldsValue({ clientName, phone, residentialAddress, averageContribution, nextOfKinName, nextOfKinPhone, nextOfKinAddress });
    }
    setViewing(null);
    setEditing(client);
    setFormOpen(true);
  };

  const handleSubmit = async (values: AjoClientInput) => {
    try {
      await save.mutateAsync({ ...values, id: editing?._id });
      toast.success(editing ? 'Ajo client updated' : 'Ajo client registered');
      setFormOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save Ajo client');
    }
  };

  const handleDelete = async (client: AjoClient) => {
    try {
      await remove.mutateAsync(client._id);
      toast.success(`${client.clientName} moved to the Recycle Bin`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete Ajo client');
    }
  };

  const columns: ColumnsType<AjoClient> = [
    { title: 'S/N', key: 'sn', width: 70, render: (_, __, index) => (page.current - 1) * page.pageSize + index + 1 },
    { title: 'Photo', key: 'photo', width: 80, render: (_, client) => <ClientPhoto client={client} size={40} /> },
    { title: 'Client Name', dataIndex: 'clientName', render: (name: string) => <Text strong>{name}</Text> },
    { title: 'Phone Number', dataIndex: 'phone' },
    { title: 'Residential Address', dataIndex: 'residentialAddress' },
    { title: 'Average Contribution', dataIndex: 'averageContribution', align: 'right', render: money },
    { title: 'Next of Kin', dataIndex: 'nextOfKinName' },
    ...(isHO ? [{ title: 'Branch', key: 'branch', render: (_: unknown, client: AjoClient) => client.branch?.name || '-' }] : []),
    {
      title: 'Actions',
      key: 'actions',
      render: (_, client) => (
        <Space>
          <Button size="small" icon={<EyeOutlined />} onClick={() => setViewing(client)}>View</Button>
          {canManage && <Button size="small" icon={<EditOutlined />} onClick={() => openForm(client)}>Edit</Button>}
          {canManage && (
            <Popconfirm
              title="Delete Ajo client"
              description="The client will be moved to the Recycle Bin, where it can be restored."
              okText="Delete"
              onConfirm={() => handleDelete(client)}
            >
              <Button size="small" danger icon={<DeleteOutlined />}>Delete</Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  const branchColumns: ColumnsType<AjoClientStats['branches'][number]> = [
    { title: 'Branch', dataIndex: 'branchName' },
    { title: 'Code', dataIndex: 'branchCode' },
    { title: 'Registered Ajo Clients', dataIndex: 'totalClients', align: 'right', sorter: (a, b) => a.totalClients - b.totalClients },
    {
      title: '',
      key: 'open',
      align: 'right',
      render: (_, branch) => <Button size="small" onClick={() => selectBranch(branch.branchId)}>View Clients</Button>,
    },
  ];

  return (
    <div className="page-container">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Card>
          <Row justify="space-between" align="middle" gutter={[12, 12]}>
            <Col>
              <Title level={3} style={{ margin: 0 }}><TeamOutlined /> Ajo Client Information</Title>
              <Text type="secondary">
                {isHO ? `Viewing Ajo clients for ${selectedBranch?.branchName || 'all branches'}` : 'Register and manage Ajo clients in your branch'}
              </Text>
            </Col>
            <Col>
              <Space wrap>
                {isHO && (
                  <Select
                    aria-label="Filter by branch"
                    value={branchId || 'all'}
                    showSearch
                    optionFilterProp="label"
                    style={{ minWidth: 200 }}
                    onChange={(value) => selectBranch(value === 'all' ? undefined : value)}
                    options={[
                      { value: 'all', label: 'All Branches' },
                      ...(stats?.branches || []).map((branch) => ({ value: branch.branchId, label: branch.branchName })),
                    ]}
                  />
                )}
                <Input.Search
                  allowClear
                  placeholder="Search name or phone"
                  style={{ width: 220 }}
                  onSearch={(value) => { setSearch(value.trim()); setPage((prev) => ({ ...prev, current: 1 })); }}
                />
                <Button icon={<ReloadOutlined />} loading={isFetching} onClick={() => { refetch(); refetchStats(); }}>Refresh</Button>
                {canManage && <Button type="primary" icon={<PlusOutlined />} onClick={() => openForm(null)}>Register Ajo Client</Button>}
              </Space>
            </Col>
          </Row>
        </Card>

        <Row gutter={[12, 12]}>
          <Col xs={24} sm={12} lg={8}>
            <Card>
              <Text type="secondary">{isHO ? 'Total Registered Ajo Clients (All Branches)' : 'Registered Ajo Clients'}</Text>
              <Title level={3} style={{ margin: '8px 0 0 0' }}>{stats?.totalClients ?? '-'}</Title>
            </Card>
          </Col>
          {selectedBranch && (
            <Col xs={24} sm={12} lg={8}>
              <Card>
                <Text type="secondary">{selectedBranch.branchName}</Text>
                <Title level={3} style={{ margin: '8px 0 0 0' }}>{selectedBranch.totalClients}</Title>
              </Card>
            </Col>
          )}
        </Row>

        {isHO && !branchId && (
          <Card title="Ajo Clients by Branch">
            <Table
              size="small"
              rowKey="branchId"
              columns={branchColumns}
              dataSource={stats?.branches}
              pagination={{ pageSize: 10, hideOnSinglePage: true }}
              scroll={{ x: 500 }}
            />
          </Card>
        )}

        <Card title="Ajo Clients">
          <Table
            rowKey="_id"
            columns={columns}
            dataSource={list?.clients}
            loading={isLoading}
            scroll={{ x: 1100 }}
            pagination={{
              ...page,
              total: list?.total || 0,
              showSizeChanger: true,
              onChange: (current, pageSize) => setPage({ current, pageSize }),
            }}
          />
        </Card>
      </Space>

      <Drawer
        title="Ajo Client Details"
        width={window.innerWidth <= 768 ? '100%' : 520}
        open={!!viewing}
        onClose={() => setViewing(null)}
        extra={canManage && viewing && <Button icon={<EditOutlined />} onClick={() => openForm(viewing)}>Edit</Button>}
      >
        {viewing && (
          <Space direction="vertical" size="large" style={{ width: '100%' }}>
            <ClientPhoto client={viewing} size={160} />
            <Descriptions title="Client Information" column={1} bordered size="small">
              <Descriptions.Item label="Client Name">{viewing.clientName}</Descriptions.Item>
              <Descriptions.Item label="Phone Number">{viewing.phone}</Descriptions.Item>
              <Descriptions.Item label="Residential Address">{viewing.residentialAddress}</Descriptions.Item>
              <Descriptions.Item label="Average Contribution">{money(viewing.averageContribution)}</Descriptions.Item>
              <Descriptions.Item label="Branch">{viewing.branch?.name || '-'}</Descriptions.Item>
              <Descriptions.Item label="Registered">{new Date(viewing.createdAt).toLocaleString()}</Descriptions.Item>
            </Descriptions>
            <Descriptions title="Next-of-Kin Information" column={1} bordered size="small">
              <Descriptions.Item label="Name">{viewing.nextOfKinName}</Descriptions.Item>
              <Descriptions.Item label="Phone Number">{viewing.nextOfKinPhone}</Descriptions.Item>
              <Descriptions.Item label="Address">{viewing.nextOfKinAddress}</Descriptions.Item>
            </Descriptions>
          </Space>
        )}
      </Drawer>

      <Modal
        title={editing ? 'Edit Ajo Client' : 'Register Ajo Client'}
        open={formOpen}
        onCancel={() => setFormOpen(false)}
        onOk={form.submit}
        okText={editing ? 'Save Changes' : 'Register Client'}
        confirmLoading={save.isPending}
        width={640}
        forceRender
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Title level={5}>Client Information</Title>
          <Form.Item label="Client Photograph" name="photo">
            <PhotoInput current={editing?.photo ? <ClientPhoto client={editing} size={96} /> : undefined} />
          </Form.Item>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item label="Client Name" name="clientName" rules={required('Client name')}><Input /></Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Phone Number" name="phone" rules={phoneRules('Phone number')}><Input inputMode="tel" /></Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Residential Address" name="residentialAddress" rules={required('Residential address')}><Input /></Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Average Contribution" name="averageContribution" rules={[{ required: true, message: 'Average contribution is required' }]}>
                <InputNumber<number>
                  min={0}
                  prefix="₦"
                  style={{ width: '100%' }}
                  formatter={(value) => `${value ?? ''}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={(value) => Number((value || '').replace(/,/g, ''))}
                />
              </Form.Item>
            </Col>
          </Row>
          <Title level={5}>Next-of-Kin Information</Title>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item label="Next-of-Kin Name" name="nextOfKinName" rules={required('Next-of-kin name')}><Input /></Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Next-of-Kin Phone Number" name="nextOfKinPhone" rules={phoneRules('Next-of-kin phone number')}><Input inputMode="tel" /></Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item label="Next-of-Kin Address" name="nextOfKinAddress" rules={required('Next-of-kin address')}><Input /></Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
};
