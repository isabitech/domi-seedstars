import React from 'react';
import { Typography } from 'antd';
import { money } from '../../utils/applicationFields';
import { balanceMeaning } from '../../utils/clientFields';

/** The difference between loan and savings, always with its meaning so nobody has to read a minus sign. */
export const BalanceText: React.FC<{ balance: number }> = ({ balance }) => (
  <span style={{ whiteSpace: 'nowrap' }}>
    <Typography.Text strong type={balance > 0 ? 'danger' : balance < 0 ? 'success' : undefined}>{money(Math.abs(balance))}</Typography.Text>
    <br />
    <Typography.Text type="secondary">{balanceMeaning(balance)}</Typography.Text>
  </span>
);
