import React, { useState } from 'react';
import { Alert, Button, Card, Col, Descriptions, Popconfirm, Result, Row, Space, Spin, Tabs, Typography } from 'antd';
import { ArrowLeftOutlined, CheckOutlined, CloseOutlined, EditOutlined, SendOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useWithdrawal, useWithdrawalAction, type Withdrawal, type WithdrawalAction } from '../../hooks/AjoWithdrawals/useAjoWithdrawals';
import { HistoryTimeline } from '../../components/applications/HistoryTimeline';
import { RejectDialog } from '../../components/applications/RejectDialog';
import { WithdrawalSections } from '../../components/ajo-withdrawals/WithdrawalSections';
import { LoanStatusTag } from '../../components/loans/LoanStatusTag';
import { describeWithdrawalChange, WITHDRAWAL_HISTORY_LABELS } from '../../utils/ajoWithdrawalFields';
import { DownloadButton } from '../../components/downloads/DownloadButton';
import { useGetMe } from '../../hooks/Auth/useGetMe';
import { WITHDRAWAL_EXPORT } from '../../utils/downloads';
import { money } from '../../utils/applicationFields';

const { Title, Text } = Typography;
const when = (value?: string) => (value ? new Date(value).toLocaleString() : '-');

const Details: React.FC<{ withdrawal: Withdrawal }> = ({ withdrawal }) => {
  const navigate = useNavigate();
  const act = useWithdrawalAction();
  const { data: me } = useGetMe();
  const atBranch = me?.data?.role === 'BR';
  // Head Office may finish the approval without waiting: the first approval is then recorded on the manager's behalf.
  const onBehalf = !withdrawal.branchApprovedAt;
  const [rejecting, setRejecting] = useState(false);
  const can = (action: WithdrawalAction) => withdrawal.actions.includes(action);

  const run = async (action: Exclude<WithdrawalAction, 'edit'>, done: string, reason?: string) => {
    try {
      await act.mutateAsync({ id: withdrawal._id, version: withdrawal.version, action, reason });
      toast.success(done);
      setRejecting(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'The action could not be completed');
    }
  };

  const { bank } = withdrawal;
  const progress = [
    ['Submitted', withdrawal.submittedBy?.name, withdrawal.submittedAt],
    [withdrawal.branchApprovedOnBehalf ? 'Branch Approval (Head Office, on behalf of the BM)' : 'Branch Manager Approval', withdrawal.branchApprovedBy?.name, withdrawal.branchApprovedAt],
    ['Final Approval (Head Office)', withdrawal.approvedBy?.name, withdrawal.approvedAt],
    ['Payment Confirmed', withdrawal.completedBy?.name, withdrawal.completedAt],
  ];

  return (
    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
      <Card>
        <Row justify="space-between" align="middle" gutter={[12, 12]}>
          <Col>
            <Button type="link" icon={<ArrowLeftOutlined />} style={{ padding: 0 }} onClick={() => navigate('/app/ajo-withdrawals')}>Ajo Withdrawal</Button>
            <Title level={3} style={{ margin: 0 }}>{withdrawal.client.name}</Title>
            <Space wrap>
              <Text type="secondary">{withdrawal.reference}</Text>
              <Text type="secondary">{withdrawal.branch?.name || '-'}</Text>
              <LoanStatusTag status={withdrawal.status} />
            </Space>
          </Col>
          <Col>
            <Space wrap>
              <DownloadButton spec={WITHDRAWAL_EXPORT} id={withdrawal._id} />
              {can('edit') && <Button icon={<EditOutlined />} onClick={() => navigate(`/app/ajo-withdrawals/${withdrawal._id}/edit`)}>Edit</Button>}
              {can('reject') && <Button danger icon={<CloseOutlined />} onClick={() => setRejecting(true)}>Reject</Button>}
              {can('approve') && (
                <Popconfirm
                  title={atBranch ? 'Approve this withdrawal?' : onBehalf ? 'Approve on behalf of the Branch Manager and give the final approval?' : 'Give the final approval?'}
                  description={(
                    <div style={{ maxWidth: 340 }}>
                      {atBranch
                        ? 'Your approval will be recorded. Head Office gives the final approval.'
                        : `${onBehalf ? 'The Branch Manager has not approved yet. Both approvals will be recorded in your name. ' : ''}The withdrawal will be ready for payment.`}
                    </div>
                  )}
                  okText="Yes, Approve"
                  placement="bottomRight"
                  onConfirm={() => run('approve', atBranch ? 'Branch approval recorded' : 'Withdrawal approved')}
                >
                  <Button type="primary" icon={<CheckOutlined />} loading={act.isPending}>{atBranch ? 'Approve' : onBehalf ? 'Approve for BM and Finalise' : 'Give Final Approval'}</Button>
                </Popconfirm>
              )}
              {can('resubmit') && (
                <Popconfirm title="Resubmit this withdrawal?" okText="Yes, Resubmit" onConfirm={() => run('resubmit', 'Application resubmitted')}>
                  <Button type="primary" icon={<SendOutlined />} loading={act.isPending}>Resubmit</Button>
                </Popconfirm>
              )}
              {can('complete') && (
                <Popconfirm
                  title="Has the client been paid?"
                  description={(
                    <div style={{ maxWidth: 320 }}>
                      Confirm only after {money(withdrawal.totalPayable)} has been paid to {bank.accountName}, {bank.accountNumber}, {bank.bankName}. This cannot be undone.
                    </div>
                  )}
                  okText="Yes, Paid"
                  placement="bottomRight"
                  onConfirm={() => run('complete', 'Payment confirmed. The withdrawal is now Successful')}
                >
                  <Button type="primary" icon={<CheckOutlined />} loading={act.isPending}>Confirm Payment</Button>
                </Popconfirm>
              )}
            </Space>
          </Col>
        </Row>
      </Card>

      {withdrawal.status === 'rejected' && (
        <Alert
          type="error"
          showIcon
          message={`Rejected ${withdrawal.rejectedStage === 'branch' ? 'at the branch' : 'by Head Office'}: ${withdrawal.rejectionReason}`}
          description={`${withdrawal.rejectedBy?.name || 'Unknown user'}, ${when(withdrawal.rejectedAt)}`}
        />
      )}

      {withdrawal.status === 'pending' && onBehalf && withdrawal.submittedByMe && (
        <Alert type="info" showIcon message="You submitted this application, so another authorised user must give the first approval." />
      )}

      <Card size="small" title="Progress">
        <Descriptions
          size="small"
          column={{ xs: 1, sm: 2, lg: 4 }}
          layout="vertical"
          items={progress.map(([label, name, at]) => ({
            key: label!,
            label,
            children: at
              ? <span>{name || 'Unknown user'}<br /><Text type="secondary">{when(at)}</Text></span>
              : <Text type="secondary">Not yet</Text>,
          }))}
        />
      </Card>

      <Tabs
        items={[
          { key: 'application', label: 'Application', children: <WithdrawalSections data={withdrawal} /> },
          {
            key: 'history',
            label: `History (${withdrawal.history.length})`,
            children: <HistoryTimeline entries={withdrawal.history} labels={WITHDRAWAL_HISTORY_LABELS} describe={describeWithdrawalChange} />,
          },
          { key: 'original', label: 'Original Submission', children: <WithdrawalSections data={withdrawal.original} /> },
        ]}
      />

      <RejectDialog
        open={rejecting}
        busy={act.isPending}
        onReject={(reason) => run('reject', 'Application rejected', reason)}
        onClose={() => setRejecting(false)}
      />
    </Space>
  );
};

export const AjoWithdrawalDetailsPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: withdrawal, isLoading, error } = useWithdrawal(id);

  if (isLoading) return <Spin style={{ display: 'block', margin: '80px auto' }} />;
  if (!withdrawal) {
    return (
      <Result
        status="warning"
        title={error?.message || 'Ajo withdrawal not found'}
        extra={<Button onClick={() => navigate('/app/ajo-withdrawals')}>Back to Ajo Withdrawal</Button>}
      />
    );
  }
  return <div className="page-container"><Details key={withdrawal._id} withdrawal={withdrawal} /></div>;
};
