import React from 'react';
import { Card, Descriptions, Space } from 'antd';
import type { WithdrawalSnapshot } from '../../hooks/AjoWithdrawals/useAjoWithdrawals';
import { WITHDRAWAL_SECTIONS } from '../../utils/ajoWithdrawalFields';
import { showValue } from '../../utils/applicationFields';
import { PayableCalculation } from './PayableCalculation';

/** Read-only view of a complete withdrawal form. */
export const WithdrawalSections: React.FC<{ data: WithdrawalSnapshot }> = ({ data }) => (
  <Space direction="vertical" size="middle" style={{ width: '100%' }}>
    {WITHDRAWAL_SECTIONS.map((section) => {
      const values = data[section.key] as Record<string, unknown>;
      return (
        <Card key={section.key} title={section.title} size="small">
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <Descriptions
              bordered
              size="small"
              column={{ xs: 1, sm: 1, md: 1, lg: 2 }}
              items={section.fields.map((field) => ({ key: field.key, label: field.label, children: showValue(field, values?.[field.key]) }))}
            />
            {section.key === 'finance' && <PayableCalculation finance={data.finance} />}
          </Space>
        </Card>
      );
    })}
  </Space>
);
