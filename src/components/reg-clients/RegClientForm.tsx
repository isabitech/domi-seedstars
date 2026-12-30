import React from 'react';
import { Alert, Col, Form, Input, InputNumber, Modal, Row, Select, Typography } from 'antd';
import { toast } from 'sonner';
import { useSaveRegClient, type RegClientFields } from '../../hooks/RegClients/useRegClients';
import { calculateBalance, MOVE_REASON_OPTIONS } from '../../utils/clientFields';
import { BalanceText } from './BalanceText';

const { Text, Title } = Typography;
const required = (label: string) => [{ required: true, whitespace: true, message: `${label} is required` }];
const phoneRules = (label: string) => [
  ...required(label),
  { pattern: /^[0-9+\-\s()]{7,20}$/, message: 'Enter a valid phone number' },
];

const TextField: React.FC<{ name: keyof RegClientFields; label: string; phone?: boolean }> = ({ name, label, phone }) => (
  <Col xs={24} sm={12}>
    <Form.Item label={label} name={name} rules={phone ? phoneRules(label) : required(label)}>
      <Input maxLength={300} inputMode={phone ? 'tel' : undefined} />
    </Form.Item>
  </Col>
);

const AmountField: React.FC<{ name: keyof RegClientFields; label: string }> = ({ name, label }) => (
  <Col xs={24} sm={12}>
    <Form.Item label={label} name={name} rules={[{ required: true, message: `${label} is required. Enter 0 if there is none` }]}>
      <InputNumber<number>
        min={0}
        max={1e12}
        prefix="₦"
        style={{ width: '100%' }}
        formatter={(value) => {
          const [whole, decimals] = `${value ?? ''}`.split('.');
          const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
          return decimals === undefined ? grouped : `${grouped}.${decimals}`;
        }}
        parser={(value) => Number((value || '').replace(/[^\d.]/g, ''))}
      />
    </Form.Item>
  </Col>
);

interface RegClientFormProps {
  title: string;
  okText: string;
  /** Values to start with: the loan client being moved, or the Reg client being edited. */
  initial?: Partial<RegClientFields>;
  id?: string;
  clientId?: string;
  onClose: () => void;
}

/** Mount this only while it is open. */
export const RegClientForm: React.FC<RegClientFormProps> = ({ title, okText, initial, id, clientId, onClose }) => {
  const [form] = Form.useForm<RegClientFields>();
  const loan = Form.useWatch('loanAmount', form);
  const savings = Form.useWatch('savingsAmount', form);
  const save = useSaveRegClient();

  const submit = async (values: RegClientFields) => {
    try {
      await save.mutateAsync({ ...values, id, clientId });
      toast.success(id ? 'Changes saved' : `${values.clientName} is now in Reg Clients`);
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'The client could not be saved');
    }
  };

  return (
    <Modal open title={title} okText={okText} width={680} confirmLoading={save.isPending} onOk={form.submit} onCancel={onClose}>
      <Form form={form} layout="vertical" initialValues={initial} onFinish={submit}>
        {clientId && (
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
            message="The client will leave Loan Clients and appear in Reg Clients. The full record is kept, and the move can be undone."
          />
        )}
        <Title level={5}>Client Information</Title>
        <Row gutter={12}>
          <TextField name="clientName" label="Client Full Name" />
          <TextField name="phone" label="Client Phone Number" phone />
          <TextField name="residentialAddress" label="Client Address" />
        </Row>
        <Title level={5}>Guarantor Information</Title>
        <Row gutter={12}>
          <TextField name="guarantorName" label="Guarantor Full Name" />
          <TextField name="guarantorPhone" label="Guarantor Phone Number" phone />
          <TextField name="guarantorAddress" label="Guarantor Address" />
        </Row>
        <Title level={5}>Reason and Officers</Title>
        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item label="Reason for Moving" name="reason" rules={[{ required: true, message: 'Reason for moving is required' }]}>
              <Select placeholder="Select a reason" options={MOVE_REASON_OPTIONS} />
            </Form.Item>
          </Col>
          <TextField name="boInCharge" label="BO in Charge" />
          <TextField name="bmInCharge" label="BM in Charge" />
        </Row>
        <Title level={5}>Financial Position</Title>
        <Row gutter={12}>
          <AmountField name="savingsAmount" label="Savings Amount" />
          <AmountField name="loanAmount" label="Loan Amount" />
        </Row>
        <Text type="secondary">Balance (calculated)</Text><br />
        <BalanceText balance={calculateBalance(loan, savings)} />
      </Form>
    </Modal>
  );
};
