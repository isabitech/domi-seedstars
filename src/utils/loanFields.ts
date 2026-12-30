import type { LoanFormValues, LoanSnapshot, LoanStatus } from '../hooks/Loans/useLoans';
import { BANK_FIELDS, changeDescriber, type FieldOption, type FormField, type FormSection } from './applicationFields';
import { GENDER_OPTIONS, LOAN_TYPE_OPTIONS } from './loanTypes';

const same = (values: string[]): FieldOption[] => values.map((value) => ({ value, label: value }));

const MARITAL_OPTIONS: FieldOption[] = [
  { value: 'single', label: 'Single' },
  { value: 'married', label: 'Married' },
  { value: 'divorced', label: 'Divorced' },
  { value: 'separated', label: 'Separated' },
  { value: 'widowed', label: 'Widowed' },
];

const ID_TYPE_OPTIONS: FieldOption[] = [
  { value: 'nin', label: 'National ID (NIN)' },
  { value: 'voters_card', label: "Voter's Card" },
  { value: 'drivers_licence', label: "Driver's Licence" },
  { value: 'passport', label: 'International Passport' },
  { value: 'other', label: 'Other' },
];

/** The six separate components taken off the amount applied for. */
export const DEDUCTION_FIELDS: FormField[] = [
  { key: 'outstandingLoan', label: 'Outstanding Loan Amount', type: 'money' },
  { key: 'savings', label: 'Savings Amount for the New Loan', type: 'money' },
  { key: 'insurance', label: 'Insurance Amount', type: 'money' },
  { key: 'form', label: 'Form Amount', type: 'money' },
  { key: 'registration', label: 'Registration Amount', type: 'money' },
  { key: 'fines', label: 'Fines and Other Charges', type: 'money' },
];

/** One description of the application: used by the form, the details page and the history. */
export const LOAN_SECTIONS: FormSection<keyof LoanFormValues>[] = [
  {
    key: 'borrower',
    title: 'Borrower Information',
    fields: [
      { key: 'fullName', label: 'Full Name', type: 'text' },
      { key: 'phone', label: 'Phone Number', type: 'phone' },
      { key: 'gender', label: 'Gender', type: 'select', options: GENDER_OPTIONS },
      { key: 'age', label: 'Age', type: 'number', min: 18 },
      { key: 'idType', label: 'Identification Type', type: 'select', options: ID_TYPE_OPTIONS },
      { key: 'idNumber', label: 'Identification Number', type: 'text' },
      { key: 'residentialAddress', label: 'Residential Address', type: 'text', wide: true },
      { key: 'businessAddress', label: 'Business Address', type: 'text', wide: true },
      { key: 'occupation', label: 'Business or Occupation', type: 'text' },
      { key: 'businessDuration', label: 'Duration of Business', type: 'text', hint: 'For example: 5 years' },
      { key: 'averageMonthlyIncome', label: 'Average Monthly Income', type: 'money' },
      { key: 'maritalStatus', label: 'Marital Status', type: 'select', options: MARITAL_OPTIONS },
      { key: 'dependants', label: 'Number of Dependants', type: 'number', min: 0 },
      { key: 'religion', label: 'Religion', type: 'select', options: same(['Christianity', 'Islam', 'Traditional', 'Other']) },
      { key: 'membershipDate', label: 'Date of Membership', type: 'date' },
      { key: 'loanNumber', label: 'Loan Number', type: 'text' },
    ],
  },
  {
    key: 'guarantor',
    title: 'Guarantor Information',
    fields: [
      { key: 'fullName', label: 'Full Name', type: 'text' },
      { key: 'phone', label: 'Phone Number', type: 'phone' },
      { key: 'residentialAddress', label: 'Residential Address', type: 'text', wide: true },
      { key: 'businessAddress', label: 'Business Address', type: 'text', wide: true },
      { key: 'occupation', label: 'Business or Occupation', type: 'text' },
      { key: 'age', label: 'Age', type: 'number', min: 18 },
      { key: 'dependants', label: 'Number of Dependants', type: 'number', min: 0 },
      { key: 'relationship', label: 'Relationship with Borrower', type: 'text' },
    ],
  },
  {
    key: 'previousLoan',
    title: 'Previous Loan Information',
    fields: [
      { key: 'lastLoanDate', label: 'Date Last Loan Was Received', type: 'date', optional: true, hint: 'Leave empty for a first loan' },
      { key: 'lastLoanAmount', label: 'Amount of Last Loan', type: 'money', optional: true, hint: 'Leave empty for a first loan' },
      { key: 'currentSavingsBalance', label: 'Current Savings Balance', type: 'money', hint: 'Savings already with the company. Not part of the calculation below.' },
    ],
  },
  {
    key: 'loan',
    title: 'New Loan Application',
    fields: [
      { key: 'amountApplied', label: 'Loan Amount Applied For', type: 'money', min: 0.01 },
      { key: 'loanType', label: 'Loan Type', type: 'select', options: LOAN_TYPE_OPTIONS },
      ...DEDUCTION_FIELDS,
    ],
  },
  { key: 'bank', title: 'Client Bank Account', fields: BANK_FIELDS },
];

export const LOAN_STATUS: Record<LoanStatus, { label: string; color: string }> = {
  awaiting_branch: { label: 'Awaiting Branch Approval', color: 'gold' },
  pending: { label: 'Pending', color: 'blue' },
  approved: { label: 'Approved', color: 'cyan' },
  rejected: { label: 'Rejected', color: 'red' },
  successful: { label: 'Successful', color: 'green' },
};

export const HISTORY_LABELS: Record<string, string> = {
  submitted: 'Submitted by the branch',
  resubmitted: 'Corrected and resubmitted',
  edited: 'Edited',
  branch_approved: 'First approval given (branch)',
  branch_rejected: 'Rejected at the branch',
  approved: 'Final approval given (Head Office)',
  rejected: 'Rejected by Head Office',
  disbursed: 'Disbursement confirmed',
};

const CALCULATED: Record<string, FormField> = {
  totalDeductions: { key: 'totalDeductions', label: 'Total Deductions', type: 'money' },
  netPayable: { key: 'netPayable', label: 'Net Loan Amount Payable', type: 'money' },
};

export const describeLoanChange = changeDescriber(LOAN_SECTIONS, CALCULATED);

/** Same calculation as the server, for the live preview while typing. */
export const calculateLoan = (loan?: Partial<LoanFormValues['loan']>): Pick<LoanSnapshot, 'totalDeductions' | 'netPayable'> => {
  const cents = (value: number) => Math.round(value * 100) / 100;
  const amounts = (loan || {}) as Record<string, number | undefined>;
  const totalDeductions = cents(DEDUCTION_FIELDS.reduce((sum, field) => sum + (amounts[field.key] || 0), 0));
  return { totalDeductions, netPayable: cents((amounts.amountApplied || 0) - totalDeductions) };
};
