import React from 'react';
import { Alert, Button, Card, Form, Result, Row, Space, Spin, Typography } from 'antd';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useGetMe } from '../../hooks/Auth/useGetMe';
import { useLoan, useLoanAction, useSaveLoan, type LoanApplication, type LoanFormValues, type LoanInput } from '../../hooks/Loans/useLoans';
import { FieldInput } from '../../components/applications/FieldInput';
import { LoanCalculation } from '../../components/loans/LoanCalculation';
import { PhotoInput } from '../../components/photo/PhotoInput';
import { SecurePhoto } from '../../components/photo/SecurePhoto';
import { DEDUCTION_FIELDS, LOAN_SECTIONS } from '../../utils/loanFields';

const { Title, Text } = Typography;

const LoanForm: React.FC<{ application?: LoanApplication }> = ({ application }) => {
  const navigate = useNavigate();
  const [form] = Form.useForm<LoanInput>();
  const loan = Form.useWatch<Partial<LoanFormValues['loan']>>('loan', form);
  const save = useSaveLoan();
  const act = useLoanAction();
  // Fixed when the form opens: if someone changes the application meanwhile, the server refuses to overwrite it.
  const [opened] = React.useState(application);
  const [version, setVersion] = React.useState(application?.version);
  const canResubmit = !!opened?.actions.includes('resubmit');

  const initialValues = opened
    ? Object.fromEntries(LOAN_SECTIONS.map(({ key }) => [key, opened[key]]))
    : { loan: Object.fromEntries(DEDUCTION_FIELDS.map(({ key }) => [key, 0])) };

  const submit = async (resubmit: boolean) => {
    let values: LoanInput;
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
      form.setFieldValue('photo', undefined);
      if (resubmit) await act.mutateAsync({ id: saved._id, action: 'resubmit', version: saved.version });
      toast.success(opened ? (resubmit ? 'Application corrected and resubmitted' : 'Changes saved') : `Application ${saved.reference} submitted`);
      navigate(`/app/loans/${saved._id}`, { replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'The application could not be saved');
    }
  };

  const busy = save.isPending || act.isPending;

  return (
    <Form form={form} layout="vertical" initialValues={initialValues} disabled={busy}>
      <Space direction="vertical" size="middle" style={{ width: '100%' }}>
        <Card>
          <Title level={3} style={{ margin: 0 }}>{opened ? `Edit Application ${opened.reference}` : 'Add New Loan'}</Title>
          <Text type="secondary">
            {opened ? 'Every change is recorded in the application history.' : 'Complete every section, check the calculation, then submit for approval.'}
          </Text>
        </Card>
        {opened?.status === 'rejected' && (
          <Alert type="error" showIcon message="Reason for rejection" description={opened.rejectionReason} />
        )}
        {LOAN_SECTIONS.map((section) => (
          <Card key={section.key} title={section.title}>
            {section.key === 'borrower' && (
              <Form.Item label="Client Photograph" name="photo">
                <PhotoInput
                  current={opened?.photo
                    ? <SecurePhoto url={`/loans/${opened._id}/photo/${opened.photo}`} photoId={opened.photo} size={96} />
                    : undefined}
                />
              </Form.Item>
            )}
            <Row gutter={16}>
              {section.fields.map((field) => <FieldInput key={field.key} sectionKey={section.key} field={field} />)}
            </Row>
            {section.key === 'loan' && <LoanCalculation loan={loan} editing />}
          </Card>
        ))}
        <Card>
          <Space wrap>
            {!opened && <Button type="primary" size="large" loading={busy} onClick={() => submit(false)}>Submit Application</Button>}
            {canResubmit && <Button type="primary" size="large" loading={busy} onClick={() => submit(true)}>Save and Resubmit</Button>}
            {opened && <Button type={canResubmit ? 'default' : 'primary'} size="large" loading={busy} onClick={() => submit(false)}>Save Changes</Button>}
            <Button size="large" onClick={() => navigate(opened ? `/app/loans/${opened._id}` : '/app/loans')}>Cancel</Button>
          </Space>
        </Card>
      </Space>
    </Form>
  );
};

export const LoanFormPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: me } = useGetMe();
  const { data: application, isLoading, error } = useLoan(id);
  const user = me?.data;

  if (!user || isLoading) return <Spin style={{ display: 'block', margin: '80px auto' }} />;

  // An application may leave the editable state while the form is open; the server then refuses the save.
  const allowed = id ? !!application : user.role !== 'HO' && !!user.permissions?.includes('loans:submit');
  if (!allowed) {
    return (
      <Result
        status="warning"
        title={error?.message || 'You cannot submit loan applications from here'}
        extra={<Button onClick={() => navigate('/app/loans')}>Back to Loan Processing</Button>}
      />
    );
  }
  return <div className="page-container"><LoanForm key={id || 'new'} application={application} /></div>;
};
