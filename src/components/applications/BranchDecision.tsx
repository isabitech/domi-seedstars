import React from 'react';
import { Typography } from 'antd';

export interface BranchDecisionFields {
  status: string;
  branchApprovedAt?: string;
  branchApprovedOnBehalf?: boolean;
  rejectedStage?: 'branch' | 'head_office';
}

/** Whether the Branch Manager has acted, or Head Office acted instead. Shown under the status in lists. */
export const BranchDecision: React.FC<{ application: BranchDecisionFields }> = ({ application }) => {
  const { status, branchApprovedAt, branchApprovedOnBehalf, rejectedStage } = application;
  let text = '';
  if (status === 'rejected') text = rejectedStage === 'branch' ? 'Rejected at the branch' : 'Rejected by Head Office';
  else if (branchApprovedAt) text = branchApprovedOnBehalf ? 'Head Office approved for the BM' : 'BM approved';
  else if (status === 'pending') text = 'BM has not acted yet';
  return text ? <Typography.Text type="secondary" style={{ whiteSpace: 'nowrap' }}>{text}</Typography.Text> : null;
};
