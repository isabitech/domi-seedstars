import React from 'react';
import { Col, DatePicker, Form, Input, InputNumber, Select } from 'antd';
import type { Rule } from 'antd/es/form';
import dayjs, { type Dayjs } from 'dayjs';
import type { FormField } from '../../utils/applicationFields';

const DAY = 'YYYY-MM-DD';

const rulesFor = (field: FormField): Rule[] => {
  const isText = ['text', 'phone', 'account'].includes(field.type);
  return [
    ...(field.optional ? [] : [{ required: true, message: `${field.label} is required`, ...(isText && { whitespace: true }) }]),
    ...(field.type === 'phone' ? [{ pattern: /^[0-9+\-\s()]{7,20}$/, message: 'Enter a valid phone number' }] : []),
    ...(field.type === 'account' ? [{ pattern: /^\d{10}$/, message: 'Account number must be 10 digits' }] : []),
  ];
};

const inputFor = (field: FormField) => {
  switch (field.type) {
    case 'select':
      return <Select options={field.options} placeholder="Select" />;
    case 'date':
      return <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} disabledDate={field.future ? undefined : (day) => day.isAfter(dayjs(), 'day')} />;
    case 'number':
      return <InputNumber min={field.min ?? 0} max={100} precision={0} style={{ width: '100%' }} />;
    case 'money':
      return (
        <InputNumber<number>
          min={field.min ?? 0}
          max={1e12}
          precision={2}
          prefix="₦"
          style={{ width: '100%' }}
          formatter={(value, info) => {
            const [whole, decimals] = `${value ?? ''}`.split('.');
            const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
            // Hide ".00", but never while the user is still typing the kobo.
            return decimals === undefined || (!info?.userTyping && /^0*$/.test(decimals)) ? grouped : `${grouped}.${decimals}`;
          }}
          parser={(value) => Number((value || '').replace(/[^\d.]/g, ''))}
        />
      );
    default:
      return <Input maxLength={field.type === 'account' ? 10 : 300} inputMode={field.type === 'text' ? undefined : 'tel'} />;
  }
};

/** One labelled input of an application form, with its validation. Use inside an antd Form and Row. */
export const FieldInput: React.FC<{ sectionKey: string; field: FormField }> = ({ sectionKey, field }) => (
  <Col xs={24} sm={12} lg={field.wide ? 12 : 8}>
    <Form.Item
      label={field.label}
      name={[sectionKey, field.key]}
      rules={rulesFor(field)}
      extra={field.hint}
      // Dates are kept as plain YYYY-MM-DD text, so no time zone can move them.
      {...(field.type === 'date' && {
        getValueProps: (value?: string | null) => ({ value: value ? dayjs(value, DAY) : null }),
        normalize: (value: Dayjs | null) => (value ? value.format(DAY) : null),
      })}
    >
      {inputFor(field)}
    </Form.Item>
  </Col>
);
