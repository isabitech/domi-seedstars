import type { FieldOption } from './applicationFields';

export const AJO_TYPE_OPTIONS: FieldOption[] = [
  { value: 'daily', label: 'Daily Ajo' },
  { value: 'weekly', label: 'Weekly Ajo' },
  { value: 'monthly', label: 'Monthly Ajo' },
  { value: 'target', label: 'Target Ajo' },
  { value: 'fixed_term', label: 'Fixed-Term Ajo' },
  { value: 'rotational', label: 'Rotational Ajo' },
  { value: 'emergency', label: 'Emergency Ajo' },
  { value: 'unscheduled', label: 'Unscheduled Ajo' },
];

export const MOVE_REASON_OPTIONS: FieldOption[] = [
  { value: 'death', label: 'Death' },
  { value: 'run_away', label: 'Run Away' },
  { value: 'property', label: 'Property' },
  { value: 'senate_decision', label: 'Senate Decision' },
  { value: 'others', label: 'Others' },
];

const labelOf = (options: FieldOption[]) => (value?: unknown) => options.find((option) => option.value === value)?.label || '';
export const ajoTypeLabel = labelOf(AJO_TYPE_OPTIONS);
export const moveReasonLabel = labelOf(MOVE_REASON_OPTIONS);

/** Loan higher than savings: the client still owes. Savings higher: the difference is payable to the client. */
export const calculateBalance = (loan = 0, savings = 0) => Math.round((loan - savings) * 100) / 100;
export const balanceMeaning = (balance: number) =>
  (balance > 0 ? 'Outstanding loan balance' : balance < 0 ? 'Payable to client' : 'Fully settled');
