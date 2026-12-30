import React from 'react';
import { Tag } from 'antd';
import type { LoanStatus } from '../../hooks/Loans/useLoans';
import { LOAN_STATUS } from '../../utils/loanFields';

export const LoanStatusTag: React.FC<{ status: LoanStatus }> = ({ status }) => (
  <Tag color={LOAN_STATUS[status].color}>{LOAN_STATUS[status].label}</Tag>
);
