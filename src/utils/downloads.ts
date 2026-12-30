import type { MonthlyTotals } from '../hooks/Loans/useLoans';
import type { HistoryEntry } from '../components/applications/HistoryTimeline';
import { WITHDRAWAL_HISTORY_LABELS, WITHDRAWAL_SECTIONS } from './ajoWithdrawalFields';
import { showDay, showValue, type FormSection } from './applicationFields';
import { ajoTypeLabel, balanceMeaning, moveReasonLabel } from './clientFields';
import { HISTORY_LABELS, LOAN_SECTIONS, LOAN_STATUS } from './loanFields';
import { genderLabel, loanTypeLabel } from './loanTypes';

export type Cell = string | number;
export type Row = Record<string, Cell>;
export interface Sheet { name: string; rows: Row[] }

/** Makes an Excel file with one sheet for each table. Amounts stay numbers, so they can be added up. */
export const saveExcel = async (fileName: string, sheets: Sheet[]) => {
  const XLSX = await import('xlsx');
  const workbook = XLSX.utils.book_new();
  sheets.forEach(({ name, rows }) => {
    const sheet = XLSX.utils.json_to_sheet(rows);
    const headings = Object.keys(rows[0] || {});
    sheet['!cols'] = headings.map((heading) => ({
      wch: Math.min(50, Math.max(heading.length, ...rows.slice(0, 200).map((row) => String(row[heading] ?? '').length)) + 2),
    }));
    XLSX.utils.book_append_sheet(workbook, sheet, name.slice(0, 31));
  });
  XLSX.writeFile(workbook, `${fileName.replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '')}.xlsx`);
};

// Records come straight from the server; every field is optional because older ones may not have it.
export type ExportRecord = Record<string, any>;
type Column = [heading: string, value: (record: ExportRecord) => unknown];

/** How one kind of record is written to Excel. */
export interface ExportSpec {
  url: string;
  title: string;
  columns: Column[];
  nameOf: (record: ExportRecord) => string;
  historyLabels?: Record<string, string>;
  /** Headings that are added up in a TOTAL row under a list. */
  totals?: string[];
}

const moment = (value?: string) => (value ? new Date(value).toLocaleString('en-GB') : '');
const calendar = (value?: string | null) => (value ? new Date(value).toLocaleDateString('en-GB') : '');

/** Every field of the application form, with the section in the heading ("Guarantor Information: Phone Number"). */
const formColumns = (sections: FormSection[]): Column[] => sections.flatMap((section) => section.fields.map((field): Column => [
  `${section.title}: ${field.label}`,
  (record) => {
    const value = record[section.key]?.[field.key];
    if (value === null || value === undefined) return '';
    return typeof value === 'number' ? value : showValue(field, value);
  },
]));

export const branchDecision = (record: ExportRecord) => {
  if (record.rejectedStage === 'branch' && record.status === 'rejected') return 'Rejected at the branch';
  if (!record.branchApprovedAt) return 'Not given';
  return record.branchApprovedOnBehalf ? 'Approved by Head Office on behalf of the Branch Manager' : 'Approved by the Branch Manager';
};

const applicationColumns = (sections: FormSection[], calculated: Column[], finishing: Column[]): Column[] => [
  ['Reference', (r) => r.reference],
  ['Branch', (r) => r.branch?.name],
  ['Status', (r) => LOAN_STATUS[r.status as keyof typeof LOAN_STATUS]?.label],
  ...formColumns(sections),
  ...calculated,
  ['Submitted By', (r) => r.submittedBy?.name],
  ['Submitted On', (r) => moment(r.submittedAt)],
  ['Branch Manager Approval', branchDecision],
  ['Branch Approval Given By', (r) => r.branchApprovedBy?.name],
  ['Branch Approval Date', (r) => moment(r.branchApprovedAt)],
  ['Final Approval Given By', (r) => r.approvedBy?.name],
  ['Final Approval Date', (r) => moment(r.approvedAt)],
  ['Rejected By', (r) => r.rejectedBy?.name],
  ['Rejected On', (r) => moment(r.rejectedAt)],
  ['Reason for Rejection', (r) => r.rejectionReason],
  ...finishing,
];

export const LOAN_EXPORT: ExportSpec = {
  url: '/loans/export',
  title: 'Loans',
  nameOf: (r) => `${r.reference} ${r.borrower?.fullName}`,
  historyLabels: HISTORY_LABELS,
  columns: applicationColumns(
    LOAN_SECTIONS,
    [['Total Deductions', (r) => r.totalDeductions], ['Net Loan Amount Payable', (r) => r.netPayable]],
    [
      ['Disbursement Date', (r) => (r.disbursementDate ? showDay(r.disbursementDate) : '')],
      ['Disbursement Confirmed By', (r) => r.disbursedBy?.name],
    ],
  ),
  totals: ['New Loan Application: Loan Amount Applied For', 'Total Deductions', 'Net Loan Amount Payable'],
};

export const WITHDRAWAL_EXPORT: ExportSpec = {
  url: '/ajo-withdrawals/export',
  title: 'Ajo Withdrawals',
  nameOf: (r) => `${r.reference} ${r.client?.name}`,
  historyLabels: WITHDRAWAL_HISTORY_LABELS,
  columns: applicationColumns(
    WITHDRAWAL_SECTIONS,
    [['Total Amount Payable', (r) => r.totalPayable]],
    [['Payment Confirmed By', (r) => r.completedBy?.name], ['Payment Confirmed On', (r) => moment(r.completedAt)]],
  ),
  totals: ['Total Amount Payable'],
};

const OFFICERS: Column[] = [['BO in Charge', (r) => r.boInCharge], ['BM in Charge', (r) => r.bmInCharge]];
const BRANCH: Column = ['Branch', (r) => r.branch?.name];

export const LOAN_CLIENT_EXPORT: ExportSpec = {
  url: '/clients/export',
  title: 'Loan Clients',
  nameOf: (r) => r.clientName,
  columns: [
    ['UNION', (r) => r.union],
    ['CLIENTS NAME', (r) => r.clientName],
    ['PHONE NUMBER', (r) => r.clientPhone],
    ['NICK NAME', (r) => r.clientNickName],
    ['GENDER', (r) => genderLabel(r.gender)],
    ['CLIENT ADDRESS', (r) => r.clientAddress],
    ['GUARANTOR NAME', (r) => r.guarantorName],
    ['GUARANTOR PHONE NUMBER', (r) => r.guarantorPhone],
    ['GUARANTOR NICKNAME', (r) => r.guarantorNickName],
    ['GUARANTOR ADDRESS', (r) => r.guarantorAddress],
    ['PARTNER/REFEERER NAME', (r) => r.partnerReferrerName],
    ['PARTNER/REFEERER PHONE NUMBER', (r) => r.partnerReferrerPhone],
    ['PARTNER/REFEERER NICKNAME', (r) => r.partnerReferrerNickName],
    ['CLIENT CATEGORY', (r) => (r.clientCategory || '').replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())],
    ['LOAN TYPE', (r) => loanTypeLabel(r.loanType)],
    ['DISBURSEMENT DATE', (r) => calendar(r.disbursementDate)],
    ['DUE DATE', (r) => calendar(r.dueDate)],
    ['BO IN CHARGE', (r) => r.boInCharge],
    ['BM IN CHARGE', (r) => r.bmInCharge],
    ['STATUS', (r) => (r.status === 'inactive' ? 'Inactive' : 'Active')],
    ['BRANCH', (r) => r.branch?.name],
    ['DATE ADDED', (r) => calendar(r.createdAt)],
  ],
};

export const AJO_CLIENT_EXPORT: ExportSpec = {
  url: '/ajo-clients/export',
  title: 'Ajo Clients',
  nameOf: (r) => r.clientName,
  columns: [
    ['Client Name', (r) => r.clientName],
    ['Phone Number', (r) => r.phone],
    ['Residential Address', (r) => r.residentialAddress],
    ['Type of Ajo', (r) => ajoTypeLabel(r.ajoType)],
    ['Average Contribution', (r) => r.averageContribution],
    ['Date Joined', (r) => (r.joiningDate ? showDay(r.joiningDate) : calendar(r.createdAt))],
    ['Next-of-Kin Name', (r) => r.nextOfKinName],
    ['Next-of-Kin Phone Number', (r) => r.nextOfKinPhone],
    ['Next-of-Kin Address', (r) => r.nextOfKinAddress],
    ...OFFICERS,
    BRANCH,
    ['Registered On', (r) => moment(r.createdAt)],
    ['Registered By', (r) => r.createdBy?.name],
    ['Last Updated', (r) => moment(r.updatedAt)],
  ],
};

export const REG_CLIENT_EXPORT: ExportSpec = {
  url: '/reg-clients/export',
  title: 'Reg Clients',
  nameOf: (r) => r.clientName,
  columns: [
    ['Client Full Name', (r) => r.clientName],
    ['Client Phone Number', (r) => r.phone],
    ['Client Address', (r) => r.residentialAddress],
    ['Guarantor Full Name', (r) => r.guarantorName],
    ['Guarantor Phone Number', (r) => r.guarantorPhone],
    ['Guarantor Address', (r) => r.guarantorAddress],
    ['Reason for Moving', (r) => moveReasonLabel(r.reason)],
    ...OFFICERS,
    BRANCH,
    ['Moved On', (r) => calendar(r.createdAt)],
    ['Moved By', (r) => r.createdBy?.name],
    ['Savings Amount', (r) => r.savingsAmount],
    ['Loan Amount', (r) => r.loanAmount],
    ['Balance', (r) => r.loanAmount - r.savingsAmount],
    ['Meaning of Balance', (r) => balanceMeaning(r.loanAmount - r.savingsAmount)],
  ],
  totals: ['Savings Amount', 'Loan Amount', 'Balance'],
};

const deleted = (type: string, spec: ExportSpec): ExportSpec => ({
  ...spec,
  url: `/recycle-bin/${type}/export`,
  title: `Deleted ${spec.title}`,
  columns: [...spec.columns, ['Deleted On', (r) => moment(r.deletedAt)], ['Deleted By', (r) => r.deletedBy?.name]],
});
export const DELETED_EXPORTS = {
  loan: deleted('loan', LOAN_CLIENT_EXPORT),
  ajo: deleted('ajo', AJO_CLIENT_EXPORT),
  reg: deleted('reg', REG_CLIENT_EXPORT),
};

/** Monthly disbursement report: every branch, then the total. */
export const monthlyRows = ({ month, branches, count, amount, net }: MonthlyTotals): Row[] =>
  [...branches, { branchName: 'TOTAL', count, amount, net }].map((row) => ({
    Month: month, Branch: row.branchName, 'Successful Loans': row.count, 'Loan Amount': row.amount, 'Net Paid to Clients': row.net,
  }));

const cellOf = (value: unknown): Cell => (typeof value === 'number' ? Math.round(value * 100) / 100 : String(value ?? ''));

/** A list: one row for each record, then the totals. */
export const listSheets = (spec: ExportSpec, records: ExportRecord[]): Sheet[] => {
  const rows = records.map((record, index): Row => ({
    'S/N': index + 1,
    ...Object.fromEntries(spec.columns.map(([heading, value]) => [heading, cellOf(value(record))])),
  }));
  if (spec.totals) {
    const total: Row = { 'S/N': 'TOTAL' };
    spec.totals.forEach((heading) => { total[heading] = cellOf(rows.reduce((sum, row) => sum + (Number(row[heading]) || 0), 0)); });
    rows.push(total);
  }
  return [{ name: spec.title, rows }];
};

/** One record: two columns that are easy to read and print, plus the history of an application. */
export const recordSheets = (spec: ExportSpec, record: ExportRecord): Sheet[] => {
  const rows = spec.columns.map(([heading, value]): Row => ({ Information: heading, Details: cellOf(value(record)) }));
  const history = ((record.history || []) as HistoryEntry[]).map((entry): Row => ({
    Action: spec.historyLabels?.[entry.action] || entry.action,
    By: entry.byName || '',
    'Date and Time': moment(entry.at),
    Note: entry.note || '',
  }));
  return [{ name: 'Details', rows }, ...(history.length ? [{ name: 'History', rows: history }] : [])];
};
