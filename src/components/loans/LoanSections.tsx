import React from 'react';
import { Card, Descriptions, Space } from 'antd';
import type { LoanSnapshot } from '../../hooks/Loans/useLoans';
import { showValue } from '../../utils/applicationFields';
import { LOAN_SECTIONS } from '../../utils/loanFields';
import { SecurePhoto } from '../photo/SecurePhoto';
import { LoanCalculation } from './LoanCalculation';

/** Read-only view of a complete application form. */
export const LoanSections: React.FC<{
  applicationId?: string;
  data: LoanSnapshot;
  /** Shown instead of the saved photograph, for the preview before submission. */
  photo?: React.ReactNode;
}> = ({ applicationId, data, photo }) => (
  <Space direction="vertical" size="middle" style={{ width: '100%' }}>
    {LOAN_SECTIONS.map((section) => {
      const values = data[section.key] as Record<string, unknown>;
      // The six deductions are listed in the calculation itself.
      const fields = section.key === 'loan' ? section.fields.slice(0, 2) : section.fields;
      return (
        <Card key={section.key} title={section.title} size="small">
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            {section.key === 'borrower' && (photo ?? (
              <SecurePhoto url={`/loans/${applicationId}/photo/${data.photo}`} photoId={data.photo} size={140} />
            ))}
            <Descriptions
              bordered
              size="small"
              column={{ xs: 1, sm: 1, md: 1, lg: 2 }}
              items={fields.map((field) => ({ key: field.key, label: field.label, children: showValue(field, values?.[field.key]) }))}
            />
            {section.key === 'loan' && <LoanCalculation loan={data.loan} />}
          </Space>
        </Card>
      );
    })}
  </Space>
);
