import React from 'react';
import { Card } from 'antd';
import dayjs from 'dayjs';
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useDisbursementTrend } from '../../hooks/Loans/useLoans';
import { money } from '../../utils/applicationFields';

const BAR_COLOR = '#257de0';
const INK = '#191919';
const INK_SECONDARY = '#666666';
const GRID = '#ececec';

const compact = (value: number) =>
  value ? `₦${new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(value)}` : '';

/** Loan amount disbursed in each of the twelve months ending with the selected one. */
export const DisbursementTrend: React.FC<{ month: string; branchId?: string }> = ({ month, branchId }) => {
  const { data } = useDisbursementTrend(month, branchId);
  const rows = (data || []).map((row) => ({ ...row, label: dayjs(`${row.month}-01`).format('MMM YY') }));
  return (
    <Card title="Loan Amount Disbursed, 12 Months">
      <div style={{ overflowX: 'auto' }}>
        <div style={{ minWidth: 640 }}>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={rows} margin={{ top: 20, right: 8, bottom: 0, left: 8 }}>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="label" interval={0} axisLine={false} tickLine={false} tick={{ fill: INK_SECONDARY, fontSize: 12 }} />
              <YAxis width={64} axisLine={false} tickLine={false} tick={{ fill: INK_SECONDARY, fontSize: 12 }} tickFormatter={(value: number) => compact(value) || '₦0'} />
              <Tooltip
                cursor={{ fill: 'rgba(0,0,0,0.04)' }}
                formatter={(value, _name, item) => [`${money(Number(value))} (${item.payload.count} ${item.payload.count === 1 ? 'loan' : 'loans'})`, 'Disbursed']}
              />
              <Bar dataKey="amount" maxBarSize={32} radius={[4, 4, 0, 0]} fill={BAR_COLOR} isAnimationActive={false}>
                <LabelList dataKey="amount" position="top" fill={INK} fontSize={12} formatter={(value: unknown) => compact(Number(value))} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Card>
  );
};
