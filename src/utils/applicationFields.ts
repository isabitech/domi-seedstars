// Field descriptions shared by loan applications and Ajo withdrawals.
export type FieldOption = { value: string; label: string };
type FieldType = 'text' | 'phone' | 'number' | 'money' | 'date' | 'select' | 'account';

export interface FormField {
  key: string;
  label: string;
  type: FieldType;
  options?: FieldOption[];
  optional?: boolean;
  min?: number;
  wide?: boolean;
  hint?: string;
  /** Dates may not be in the future unless this is set. */
  future?: boolean;
}

export interface FormSection<Key extends string = string> {
  key: Key;
  title: string;
  fields: FormField[];
}

export const BANK_FIELDS: FormField[] = [
  { key: 'accountNumber', label: 'Account Number', type: 'account' },
  { key: 'accountName', label: 'Account Name', type: 'text' },
  { key: 'bankName', label: 'Bank Name', type: 'text' },
];

export const BRANCH_HISTORY_LABELS: Record<string, string> = {
  branch_approved: 'Approved by the Branch Manager',
  branch_approved_on_behalf: 'Approved by Head Office on behalf of the Branch Manager',
  branch_rejected: 'Rejected at the branch',
  branch_rejected_on_behalf: 'Rejected at the branch by a Head Office officer',
};

export const money = (value: number) =>
  `${value < 0 ? '-' : ''}₦${Math.abs(value).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Calendar days are stored as YYYY-MM-DD; shown as DD/MM/YYYY. */
export const showDay = (value?: string | null) => (value ? value.split('-').reverse().join('/') : '-');

export const showValue = (field: FormField, value: unknown): string => {
  if (value === null || value === undefined || value === '') return '-';
  if (field.type === 'money') return money(Number(value));
  if (field.type === 'date') return showDay(String(value));
  if (field.type === 'select') return field.options?.find((option) => option.value === value)?.label || String(value);
  return String(value);
};

export type ChangeDescriber = (path: string) => { label: string; field: FormField };

/** Finds the label for a history entry such as "borrower.phone". */
export const changeDescriber = (sections: FormSection[], calculated: Record<string, FormField>): ChangeDescriber => (path) => {
  const [sectionKey, key] = path.split('.');
  const section = sections.find((item) => item.key === sectionKey);
  const field = section?.fields.find((item) => item.key === key) || calculated[path] || { key: path, label: path, type: 'text' };
  return { label: section ? `${section.title}: ${field.label}` : field.label, field };
};
