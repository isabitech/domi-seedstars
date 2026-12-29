import React from 'react';
import { Typography } from 'antd';
import type { LoanFormValues } from '../../hooks/Loans/useLoans';
import { money } from '../../utils/applicationFields';
import { calculateLoan, DEDUCTION_FIELDS } from '../../utils/loanFields';

const { Text } = Typography;

const Line: React.FC<{ label: string; value: string; strong?: boolean; danger?: boolean }> = ({ label, value, strong, danger }) => (
  <div style={{
    display: 'flex', justifyContent: 'space-between', gap: 16, padding: '6px 0',
    borderTop: strong ? '1px solid #d9d9d9' : undefined,
  }}>
    <Text strong={strong}>{label}</Text>
    <Text strong={strong} type={danger ? 'danger' : undefined} style={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{value}</Text>
  </div>
);

/** Shows every figure used to reach the net amount payable. */
export const LoanCalculation: React.FC<{ loan?: Partial<LoanFormValues['loan']>; editing?: boolean }> = ({ loan, editing }) => {
  const { totalDeductions, netPayable } = calculateLoan(loan);
  const amounts = (loan || {}) as Record<string, number | undefined>;
  return (
    <div style={{ background: '#fafafa', border: '1px solid #f0f0f0', borderRadius: 8, padding: 16, maxWidth: 560 }}>
      <Line label="Loan Amount Applied For" value={money(amounts.amountApplied || 0)} />
      {DEDUCTION_FIELDS.map((field) => (
        <Line key={field.key} label={`Less: ${field.label}`} value={money(amounts[field.key] || 0)} />
      ))}
      <Line strong label="Total Deductions" value={money(totalDeductions)} />
      <Line strong label="Net Loan Amount Payable" value={money(netPayable)} danger={netPayable < 0} />
      {netPayable <= 0 && !!amounts.amountApplied && (
        <Text type="secondary">The deductions use up the whole loan amount.{editing && ' The application can still be submitted.'}</Text>
      )}
    </div>
  );
};
