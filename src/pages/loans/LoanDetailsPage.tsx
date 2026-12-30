import React, { useState } from 'react';
import { Alert, Button, Card, Col, DatePicker, Descriptions, Modal, Popconfirm, Result, Row, Space, Spin, Tabs, Typography } from 'antd';
import { ArrowLeftOutlined, CheckOutlined, CloseOutlined, EditOutlined, SendOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useLoan, useLoanAction, type LoanAction, type LoanApplication } from '../../hooks/Loans/useLoans';
import { HistoryTimeline } from '../../components/applications/HistoryTimeline';
import { RejectDialog } from '../../components/applications/RejectDialog';
import { LoanSections } from '../../components/loans/LoanSections';
import { LoanStatusTag } from '../../components/loans/LoanStatusTag';
import { DownloadButton } from '../../components/downloads/DownloadButton';
import { useGetMe } from '../../hooks/Auth/useGetMe';
import { LOAN_EXPORT } from '../../utils/downloads';
import { money, showDay } from '../../utils/applicationFields';
import { describeLoanChange, HISTORY_LABELS } from '../../utils/loanFields';

const { Title, Text } = Typography;
const when = (value?: string) => (value ? new Date(value).toLocaleString() : '-');

const Details: React.FC<{ application: LoanApplication }> = ({ application }) => {
  const navigate = useNavigate();
  const act = useLoanAction();
  const { data: me } = useGetMe();
  const [dialog, setDialog] = useState<'reject' | 'disburse' | null>(null);
  const [paidOn, setPaidOn] = useState(dayjs());

  const { status, actions } = application;
  const atBranch = me?.data?.role === 'BR';
  // Head Office may finish the approval without waiting: the first approval is then recorded on the manager's behalf.
  const onBehalf = !application.branchApprovedAt;
  const can = (action: LoanAction) => actions.includes(action);

  const run = async (action: Exclude<LoanAction, 'edit'>, done: string, extra: { reason?: string; disbursementDate?: string } = {}) => {
    try {
      await act.mutateAsync({ id: application._id, version: application.version, action, ...extra });
      toast.success(done);
      setDialog(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'The action could not be completed');
    }
  };

  const progress = [
    ['Submitted', application.submittedBy?.name, application.submittedAt],
    [application.branchApprovedOnBehalf ? 'Branch Approval (Head Office, on behalf of the BM)' : 'Branch Manager Approval', application.branchApprovedBy?.name, application.branchApprovedAt],
    ['Final Approval (Head Office)', application.approvedBy?.name, application.approvedAt],
    ['Disbursement Confirmed', application.disbursedBy?.name, application.disbursedAt],
  ];

  return (
    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
      <Card>
        <Row justify="space-between" align="middle" gutter={[12, 12]}>
          <Col>
            <Button type="link" icon={<ArrowLeftOutlined />} style={{ padding: 0 }} onClick={() => navigate('/app/loans')}>Loan Processing</Button>
            <Title level={3} style={{ margin: 0 }}>{application.borrower.fullName}</Title>
            <Space wrap>
              <Text type="secondary">{application.reference}</Text>
              <Text type="secondary">{application.branch?.name || '-'}</Text>
              <LoanStatusTag status={status} />
            </Space>
          </Col>
          <Col>
            <Space wrap>
              <DownloadButton spec={LOAN_EXPORT} id={application._id} />
              {can('edit') && <Button icon={<EditOutlined />} onClick={() => navigate(`/app/loans/${application._id}/edit`)}>Edit</Button>}
              {can('reject') && <Button danger icon={<CloseOutlined />} onClick={() => setDialog('reject')}>Reject</Button>}
              {can('approve') && (
                <Popconfirm
                  title={atBranch ? 'Approve this application?' : onBehalf ? 'Approve on behalf of the Branch Manager and give the final approval?' : 'Give the final approval?'}
                  description={(
                    <div style={{ maxWidth: 340 }}>
                      {atBranch
                        ? 'Your approval will be recorded. Head Office gives the final approval.'
                        : `${onBehalf ? 'The Branch Manager has not approved yet. Both approvals will be recorded in your name. ' : ''}The loan will be ready for disbursement.`}
                    </div>
                  )}
                  okText="Yes, Approve"
                  placement="bottomRight"
                  onConfirm={() => run('approve', atBranch ? 'Branch approval recorded' : 'Loan approved')}
                >
                  <Button type="primary" icon={<CheckOutlined />} loading={act.isPending}>{atBranch ? 'Approve' : onBehalf ? 'Approve for BM and Finalise' : 'Give Final Approval'}</Button>
                </Popconfirm>
              )}
              {can('resubmit') && (
                <Popconfirm
                  title="Resubmit this application?"
                  description="The Branch Manager and Head Office will review it again."
                  okText="Yes, Resubmit"
                  onConfirm={() => run('resubmit', 'Application resubmitted')}
                >
                  <Button type="primary" icon={<SendOutlined />} loading={act.isPending}>Resubmit</Button>
                </Popconfirm>
              )}
              {can('disburse') && (
                <Button type="primary" icon={<CheckOutlined />} onClick={() => { setPaidOn(dayjs()); setDialog('disburse'); }}>Confirm Disbursement</Button>
              )}
            </Space>
          </Col>
        </Row>
      </Card>

      {status === 'rejected' && (
        <Alert
          type="error"
          showIcon
          message={`Rejected ${application.rejectedStage === 'branch' ? 'at the branch' : 'by Head Office'}: ${application.rejectionReason}`}
          description={`${application.rejectedBy?.name || 'Unknown user'}, ${when(application.rejectedAt)}`}
        />
      )}
      {status === 'pending' && onBehalf && application.submittedByMe && (
        <Alert type="info" showIcon message="You submitted this application, so another authorised user must give the first approval." />
      )}

      <Card size="small" title="Progress">
        <Descriptions
          size="small"
          column={{ xs: 1, sm: 2, md: 2, lg: 4, xl: 4, xxl: 4 }}
          layout="vertical"
          items={progress.map(([label, name, at]) => ({
            key: label!,
            label,
            children: at
              ? <span>{name || 'Unknown user'}<br /><Text type="secondary">{when(at)}</Text></span>
              : <Text type="secondary">Not yet</Text>,
          }))}
        />
        {application.disbursementDate && <Text strong>Disbursed on {showDay(application.disbursementDate)}</Text>}
      </Card>

      <Tabs
        items={[
          { key: 'application', label: 'Application', children: <LoanSections applicationId={application._id} data={application} /> },
          { key: 'history', label: `History (${application.history.length})`, children: (
            <HistoryTimeline
              entries={application.history}
              labels={HISTORY_LABELS}
              describe={describeLoanChange}
              photoUrl={(photo) => `/loans/${application._id}/photo/${photo}`}
            />
          ) },
          { key: 'original', label: 'Original Submission', children: <LoanSections applicationId={application._id} data={application.original} /> },
        ]}
      />

      <RejectDialog
        open={dialog === 'reject'}
        busy={act.isPending}
        onReject={(reason) => run('reject', 'Application rejected', { reason })}
        onClose={() => setDialog(null)}
      />

      <Modal
        title="Confirm disbursement"
        open={dialog === 'disburse'}
        okText="Yes, Confirm Disbursement"
        confirmLoading={act.isPending}
        onOk={() => run('disburse', 'Disbursement confirmed. The loan is now Successful', { disbursementDate: paidOn.format('YYYY-MM-DD') })}
        onCancel={() => setDialog(null)}
      >
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          {application.netPayable > 0 ? (
            <Text>
              Confirm only after <Text strong>{money(application.netPayable)}</Text> has been paid
              to {application.bank.accountName}, {application.bank.accountNumber}, {application.bank.bankName}. This cannot be undone.
            </Text>
          ) : (
            <Text>
              The deductions use up the whole loan amount (net {money(application.netPayable)}), so no money is due to the client.
              Confirm only when the loan has been given out on these terms. This cannot be undone.
            </Text>
          )}
          <div>
            <label htmlFor="paid-on">Date of disbursement</label><br />
            <DatePicker
              id="paid-on"
              value={paidOn}
              format="DD/MM/YYYY"
              allowClear={false}
              onChange={(day) => day && setPaidOn(day)}
              disabledDate={(day) => day.isAfter(dayjs(), 'day') || day.isBefore(dayjs(application.approvedAt), 'day')}
            />
          </div>
        </Space>
      </Modal>
    </Space>
  );
};

export const LoanDetailsPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: application, isLoading, error } = useLoan(id);

  if (isLoading) return <Spin style={{ display: 'block', margin: '80px auto' }} />;
  if (!application) {
    return (
      <Result
        status="warning"
        title={error?.message || 'Loan application not found'}
        extra={<Button onClick={() => navigate('/app/loans')}>Back to Loan Processing</Button>}
      />
    );
  }
  return <div className="page-container"><Details key={application._id} application={application} /></div>;
};
