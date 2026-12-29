export type LoanType = 'daily' | 'market' | 'business' | 'emergency' | 'investment_backup';
export type Gender = 'male' | 'female';

export const LOAN_TYPE_OPTIONS: { value: LoanType; label: string }[] = [
  { value: 'daily', label: 'Daily Loan' },
  { value: 'market', label: 'Market Loan' },
  { value: 'business', label: 'Business Loan' },
  { value: 'emergency', label: 'Emergency Loan' },
  { value: 'investment_backup', label: 'Investment Backup Loan' },
];

export const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
];

export const loanTypeLabel = (value?: string | null) =>
  LOAN_TYPE_OPTIONS.find((option) => option.value === value)?.label || '';

export const genderLabel = (value?: string | null) =>
  GENDER_OPTIONS.find((option) => option.value === value)?.label || '';
