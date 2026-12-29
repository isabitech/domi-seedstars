import React, { useState } from 'react';
import { Alert, Button, Card, Form, Result, Row, Space, Spin, Typography } from 'antd';
import dayjs from 'dayjs';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useGetMe } from '../../hooks/Auth/useGetMe';
import { useSaveWithdrawal, useWithdrawal, useWithdrawalAction, type Withdrawal, type WithdrawalForm } from '../../hooks/AjoWithdrawals/useAjoWithdrawals';
import { FieldInput } from '../../components/applications/FieldInput';
import { PayableCalculation } from '../../components/ajo-withdrawals/PayableCalculation';
import { WITHDRAWAL_SECTIONS } from '../../utils/ajoWithdrawalFields';

const { Title, Text } = Typography;

const FormBody: React.FC<{ withdrawal?: Withdrawal }> = ({ withdrawal }) => {
  const navigate = useNavigate();
  const [form] = Form.useForm<WithdrawalForm>();
  const finance = Form.useWatch<Partial<WithdrawalForm['finance']>>('finance', form);
  const save = useSaveWithdrawal();
  const act = useWithdrawalAction();
  // Fixed when the form opens: if someone changes the application meanwhile, the server refuses to overwrite it.
  const [opened] = useState(withdrawal);
  const [version, setVersion] = useState(withdrawal?.version);
  const canResubmit = !!opened?.actions.includes('resubmit');
  const busy = save.isPending || act.isPending;

  const initialValues = opened
    ? Object.fromEntries(WITHDRAWAL_SECTIONS.map(({ key }) => [key, opened[key]]))
    : { finance: { charges: 0 }, dates: { withdrawalDate: dayjs().format('YYYY-MM-DD') } };

  const submit = async (resubmit: boolean) => {
    let values: WithdrawalForm;
    try {
      values = await form.validateFields();
    } catch (error) {
      const first = (error as { errorFields?: { name: (string | number)[] }[] }).errorFields?.[0];
      if (first) form.scrollToField(first.name, { block: 'center' });
      toast.error('Some fields are missing or not valid. They are marked in red.');
      return;
    }
    try {
      const saved = await save.mutateAsync({ ...values, id: opened?._id, version });
      setVersion(saved.version);
      if (resubmit) await act.mutateAsync({ id: saved._id, action: 'resubmit', version: saved.version });
      toast.success(opened ? (resubmit ? 'Application corrected and resubmitted' : 'Changes saved') : `Application ${saved.reference} submitted to Head Office`);
      navigate(`/app/ajo-withdrawals/${saved._id}`, { replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'The application could not be saved');
    }
  };

  return (
    <Form form={form} layout="vertical" initialValues={initialValues} disabled={busy}>
      <Space direction="vertical" size="middle" style={{ width: '100%' }}>
        <Card>
          <Title level={3} style={{ margin: 0 }}>{opened ? `Edit Withdrawal ${opened.reference}` : 'New Ajo Withdrawal'}</Title>
          <Text type="secondary">
            {opened ? 'Every change is recorded in the application history.' : 'Complete every section, check the payable amount, then submit to Head Office.'}
          </Text>
        </Card>
        {opened?.status === 'rejected' && (
          <Alert type="error" showIcon message="Reason for rejection" description={opened.rejectionReason} />
        )}
        {WITHDRAWAL_SECTIONS.map((section) => (
          <Card key={section.key} title={section.title}>
            <Row gutter={16}>
              {section.fields.map((field) => <FieldInput key={field.key} sectionKey={section.key} field={field} />)}
            </Row>
            {section.key === 'finance' && <PayableCalculation finance={finance} />}
          </Card>
        ))}
        <Card>
          <Space wrap>
            {!opened && <Button type="primary" size="large" loading={busy} onClick={() => submit(false)}>Submit to Head Office</Button>}
            {canResubmit && <Button type="primary" size="large" loading={busy} onClick={() => submit(true)}>Save and Resubmit</Button>}
            {opened && <Button type={canResubmit ? 'default' : 'primary'} size="large" loading={busy} onClick={() => submit(false)}>Save Changes</Button>}
            <Button size="large" onClick={() => navigate(opened ? `/app/ajo-withdrawals/${opened._id}` : '/app/ajo-withdrawals')}>Cancel</Button>
          </Space>
        </Card>
      </Space>
    </Form>
  );
};

export const AjoWithdrawalFormPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: me } = useGetMe();
  const { data: withdrawal, isLoading, error } = useWithdrawal(id);
  const user = me?.data;

  if (!user || isLoading) return <Spin style={{ display: 'block', margin: '80px auto' }} />;

  const allowed = id ? !!withdrawal : user.role !== 'HO' && !!user.permissions?.includes('ajo-withdrawals:submit');
  if (!allowed) {
    return (
      <Result
        status="warning"
        title={error?.message || 'You cannot submit Ajo withdrawals from here'}
        extra={<Button onClick={() => navigate('/app/ajo-withdrawals')}>Back to Ajo Withdrawal</Button>}
      />
    );
  }
  return <div className="page-container"><FormBody key={id || 'new'} withdrawal={withdrawal} /></div>;
};
