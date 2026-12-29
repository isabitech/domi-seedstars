import React from 'react';
import { Alert, Space, Typography } from 'antd';
import type { WithdrawalForm } from '../../hooks/AjoWithdrawals/useAjoWithdrawals';
import { calculatePayable } from '../../utils/ajoWithdrawalFields';
import { money } from '../../utils/applicationFields';

const { Text } = Typography;
const row: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', gap: 16, padding: '6px 0' };

/** Total Amount Payable = Total Amount Contributed - Charges/Fees, with warnings for figures that do not agree. */
export const PayableCalculation: React.FC<{ finance?: Partial<WithdrawalForm['finance']> }> = ({ finance }) => {
  const payable = calculatePayable(finance);
  const requested = finance?.withdrawalAmount || 0;
  const warning = payable < 0
    ? 'The charges are more than the total contributed.'
    : requested > payable && !!finance?.totalContributed && 'The withdrawal amount is more than the total amount payable.';
  return (
    <Space direction="vertical" size="small" style={{ width: '100%', maxWidth: 560 }}>
      <div style={{ background: '#fafafa', border: '1px solid #f0f0f0', borderRadius: 8, padding: 16 }}>
        <div style={row}><Text>Total Amount Contributed</Text><Text>{money(finance?.totalContributed || 0)}</Text></div>
        <div style={row}><Text>Less: Charges/Fees</Text><Text>{money(finance?.charges || 0)}</Text></div>
        <div style={{ ...row, borderTop: '1px solid #d9d9d9' }}>
          <Text strong>Total Amount Payable</Text>
          <Text strong type={payable < 0 ? 'danger' : undefined}>{money(payable)}</Text>
        </div>
        <Text type="secondary">This is the total amount returned to the client.</Text>
      </div>
      {warning && <Alert type="warning" showIcon message={warning} />}
    </Space>
  );
};
