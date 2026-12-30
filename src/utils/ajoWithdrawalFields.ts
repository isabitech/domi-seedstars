import type { WithdrawalForm } from '../hooks/AjoWithdrawals/useAjoWithdrawals';
import { BANK_FIELDS, BRANCH_HISTORY_LABELS, changeDescriber, type FormField, type FormSection } from './applicationFields';

/** One description of the withdrawal form: used by the form, the details page and the history. */
export const WITHDRAWAL_SECTIONS: FormSection<keyof WithdrawalForm>[] = [
  {
    key: 'client',
    title: 'Client Information',
    fields: [
      { key: 'name', label: 'Client Name', type: 'text' },
      { key: 'phone', label: 'Phone Number', type: 'phone' },
      { key: 'residentialAddress', label: 'Residential Address', type: 'text' },
    ],
  },
  {
    key: 'finance',
    title: 'Withdrawal and Financial Information',
    fields: [
      { key: 'withdrawalAmount', label: 'Withdrawal Amount', type: 'money', min: 0.01 },
      { key: 'totalContributed', label: 'Total Amount Contributed', type: 'money' },
      { key: 'charges', label: 'Charges/Fees', type: 'money' },
    ],
  },
  {
    key: 'dates',
    title: 'Withdrawal Dates',
    fields: [
      { key: 'withdrawalDate', label: 'Withdrawal Date', type: 'date', future: true },
      { key: 'expectedDate', label: 'Expected Withdrawal Date', type: 'date', future: true },
    ],
  },
  { key: 'bank', title: 'Destination Bank Account', fields: BANK_FIELDS },
];

const CALCULATED: Record<string, FormField> = {
  totalPayable: { key: 'totalPayable', label: 'Total Amount Payable', type: 'money' },
};

export const describeWithdrawalChange = changeDescriber(WITHDRAWAL_SECTIONS, CALCULATED);

export const WITHDRAWAL_HISTORY_LABELS: Record<string, string> = {
  submitted: 'Submitted by the branch',
  resubmitted: 'Corrected and resubmitted',
  edited: 'Edited',
  ...BRANCH_HISTORY_LABELS,
  approved: 'Final approval given (Head Office)',
  rejected: 'Rejected by Head Office',
  completed: 'Payment to the client confirmed',
};

/** Same calculation as the server, for the live preview while typing. */
export const calculatePayable = (finance?: Partial<WithdrawalForm['finance']>) =>
  Math.round(((finance?.totalContributed || 0) - (finance?.charges || 0)) * 100) / 100;
