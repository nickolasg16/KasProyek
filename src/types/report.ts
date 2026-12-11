export type ExpenseScope = 'proyek' | 'mes';

export interface ExpenseItem {
  id: string;
  date: string; // ISO format YYYY-MM-DD
  referenceNo: string;
  description: string;
  category: string;
  amount: number;
  scope: ExpenseScope;
  ketCode?: string; // e.g., "K17", "K17 A"
  paymentMethod?: string; // e.g., "Debit card"
  receiptImage?: string; // Compressed data URL of attached nota/kwitansi
  receiptFileName?: string;
}

export interface NumberedExpenseItem extends ExpenseItem {
  orderNo: number;
}

export type PeriodMode = 'auto' | 'manual';

export interface ReportMetadata {
  projectName: string;
  mesLocation: string;
  periodLabel: string;
  periodMode?: PeriodMode;
  picName: string;
  financeName: string; // e.g., "Bu Amel (Staff Keuangan Kantor)"
  openingBalance: number; // Saldo awal kas (mis. Rp 0 atau Rp 2.000.000) — tetap sama setelah reimburse
  documentTitle: string;
}

export interface SubReportSummary {
  scope: ExpenseScope;
  title: string;
  entityLabel: string;
  entityValue: string;
  items: NumberedExpenseItem[];
  attachmentPages: NumberedExpenseItem[][]; // Max 2 items per page
  openingBalance: number;
  totalExpense: number;
  reimbursementAmount: number; // Tetap sama persis dengan totalExpense agar saldo periode selanjutnya tetap = openingBalance
  nextPeriodBalance: number;
}

export interface UnifiedReportSummary {
  metadata: ReportMetadata;
  openingBalance: number;
  nextPeriodBalance: number;
  proyek: SubReportSummary;
  mes: SubReportSummary;
  totalProyek: number;
  totalMes: number;
  totalCombinedExpense: number;
  totalPaidByFinance: number; // Nominal yang dibayarkan Bu Amel (tetap = totalCombinedExpense)
  totalAttachmentBoxes: number;
  totalWithReceiptImage: number;
}

export interface ParsedLineWarning {
  lineNumber: number;
  rawLine: string;
  reason: string;
}

export interface BulkParseResult {
  items: ExpenseItem[];
  warnings: ParsedLineWarning[];
  skippedSummaryRows: number;
}

export interface UnmatchedReceiptPhoto {
  id: string;
  fileName: string;
  dataUrl: string;
}

export interface CreatedGoogleDocRecord {
  documentId: string;
  documentUrl: string;
  title: string;
  createdAt: string;
}
