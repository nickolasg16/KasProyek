import type {
  BulkParseResult,
  ExpenseItem,
  ExpenseScope,
  NumberedExpenseItem,
  ParsedLineWarning,
  ReportMetadata,
  SubReportSummary,
  UnifiedReportSummary,
} from '../types/report';

const MONTHS_ID: Record<string, string> = {
  jan: '01',
  januari: '01',
  feb: '02',
  februari: '02',
  mar: '03',
  maret: '03',
  apr: '04',
  april: '04',
  mei: '05',
  may: '05',
  jun: '06',
  juni: '06',
  jul: '07',
  juli: '07',
  agu: '08',
  ags: '08',
  agustus: '08',
  aug: '08',
  sep: '09',
  sept: '09',
  september: '09',
  okt: '10',
  oktober: '10',
  oct: '10',
  nov: '11',
  november: '11',
  des: '12',
  desember: '12',
  dec: '12',
};

const SHORT_MONTHS_DISPLAY = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const MES_KEYWORDS = [
  'mes ',
  ' mes',
  'mess',
  'andakasa',
  'air minum',
  'galon',
  'aqua',
  'listrik mes',
  'token listrik',
  'pdam',
  'wifi mes',
  'internet mes',
  'gas lpg',
  'tabung gas',
  'dapur mes',
  'kebersihan mes',
  'kontrakan',
  'asrama',
  'laundry',
  'keperluan rumah tangga',
  'di luar proyek',
  'non-proyek',
  'non proyek',
];

export function formatRupiah(amount: number): string {
  const safeValue = Number.isFinite(amount) ? Math.round(amount) : 0;
  const sign = safeValue < 0 ? '-' : '';
  const absStr = Math.abs(safeValue).toString();
  const formatted = absStr.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}Rp ${formatted}`;
}

const TERBILANG_SATUAN = [
  '',
  'satu',
  'dua',
  'tiga',
  'empat',
  'lima',
  'enam',
  'tujuh',
  'delapan',
  'sembilan',
  'sepuluh',
  'sebelas',
];

function terbilangInteger(n: number): string {
  if (n < 12) return TERBILANG_SATUAN[n];
  if (n < 20) return `${terbilangInteger(n - 10)} belas`;
  if (n < 100) {
    const rem = n % 10;
    return `${terbilangInteger(Math.floor(n / 10))} puluh${rem ? ` ${terbilangInteger(rem)}` : ''}`;
  }
  if (n < 200) {
    const rem = n - 100;
    return `seratus${rem ? ` ${terbilangInteger(rem)}` : ''}`;
  }
  if (n < 1000) {
    const rem = n % 100;
    return `${terbilangInteger(Math.floor(n / 100))} ratus${rem ? ` ${terbilangInteger(rem)}` : ''}`;
  }
  if (n < 2000) {
    const rem = n - 1000;
    return `seribu${rem ? ` ${terbilangInteger(rem)}` : ''}`;
  }
  if (n < 1_000_000) {
    const rem = n % 1000;
    return `${terbilangInteger(Math.floor(n / 1000))} ribu${rem ? ` ${terbilangInteger(rem)}` : ''}`;
  }
  if (n < 1_000_000_000) {
    const rem = n % 1_000_000;
    return `${terbilangInteger(Math.floor(n / 1_000_000))} juta${rem ? ` ${terbilangInteger(rem)}` : ''}`;
  }
  if (n < 1_000_000_000_000) {
    const rem = n % 1_000_000_000;
    return `${terbilangInteger(Math.floor(n / 1_000_000_000))} miliar${rem ? ` ${terbilangInteger(rem)}` : ''}`;
  }
  const rem = n % 1_000_000_000_000;
  return `${terbilangInteger(Math.floor(n / 1_000_000_000_000))} triliun${rem ? ` ${terbilangInteger(rem)}` : ''}`;
}

export function terbilangRupiah(amount: number): string {
  const safeValue = Number.isFinite(amount) ? Math.round(amount) : 0;
  if (safeValue === 0) return 'nol rupiah';
  const abs = Math.abs(safeValue);
  const words = terbilangInteger(abs).replace(/\s+/g, ' ').trim();
  return `${safeValue < 0 ? 'minus ' : ''}${words} rupiah`;
}

export function getPicFirstName(picName: string): string {
  const trimmed = picName.trim();
  if (!trimmed) return 'Nickolas';
  return trimmed.split(/\s+/)[0] || 'Nickolas';
}

export function formatTanggalIndo(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return isoDate || '-';
  }
  const [year, month, day] = isoDate.split('-');
  const monthIdx = Number.parseInt(month, 10) - 1;
  const monthName = SHORT_MONTHS_DISPLAY[monthIdx] ?? month;
  return `${day} ${monthName} ${year}`;
}

export function sortTransactionsChronologically(items: ExpenseItem[]): ExpenseItem[] {
  return [...items].sort((a, b) => {
    const dateCompare = a.date.localeCompare(b.date);
    if (dateCompare !== 0) return dateCompare;
    const refCompare = a.referenceNo.localeCompare(b.referenceNo);
    if (refCompare !== 0) return refCompare;
    return a.description.localeCompare(b.description);
  });
}

export function chunkAttachmentBoxes(
  items: NumberedExpenseItem[],
  maxPerPage = 2
): NumberedExpenseItem[][] {
  if (items.length === 0) return [];
  const safeMax = Math.max(1, maxPerPage);
  const pages: NumberedExpenseItem[][] = [];
  for (let i = 0; i < items.length; i += safeMax) {
    pages.push(items.slice(i, i + safeMax));
  }
  return pages;
}

function normalizeOpeningBalance(value: number | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.round(value));
}

function buildSubReport(
  scope: ExpenseScope,
  items: ExpenseItem[],
  metadata: ReportMetadata
): SubReportSummary {
  const filtered = sortTransactionsChronologically(
    items.filter((item) => item.scope === scope)
  );
  const numbered: NumberedExpenseItem[] = filtered.map((item, idx) => ({
    ...item,
    orderNo: idx + 1,
  }));

  const totalExpense = numbered.reduce(
    (sum, item) => sum + (Number.isFinite(item.amount) ? Math.max(0, Math.round(item.amount)) : 0),
    0
  );

  // Sistem Dana Tetap (Imprest): berapa pun saldo awal kas (mis. Rp 0 atau Rp 2.000.000),
  // yang dibayarkan/di-reimburse kantor tetap sama persis dengan Total Pengeluaran
  // agar saldo kas untuk periode selanjutnya tetap terjaga sebesar openingBalance.
  const openingBalance = normalizeOpeningBalance(metadata.openingBalance);
  const reimbursementAmount = totalExpense;
  const nextPeriodBalance = openingBalance;

  return {
    scope,
    title:
      scope === 'proyek'
        ? 'LAPORAN PENGELUARAN KAS & REIMBURSEMENT PROYEK'
        : 'LAPORAN PENGELUARAN KAS & REIMBURSEMENT DI LUAR PROYEK',
    entityLabel: scope === 'proyek' ? 'Nama Proyek' : 'Lokasi / Unit Mes',
    entityValue: scope === 'proyek' ? metadata.projectName : metadata.mesLocation,
    items: numbered,
    attachmentPages: chunkAttachmentBoxes(numbered, 2),
    openingBalance,
    totalExpense,
    reimbursementAmount,
    nextPeriodBalance,
  };
}

export function computeUnifiedReport(
  items: ExpenseItem[],
  metadata: ReportMetadata
): UnifiedReportSummary {
  const openingBalance = normalizeOpeningBalance(metadata.openingBalance);
  const proyek = buildSubReport('proyek', items, metadata);
  const mes = buildSubReport('mes', items, metadata);
  const totalProyek = proyek.totalExpense;
  const totalMes = mes.totalExpense;
  const totalCombinedExpense = totalProyek + totalMes;
  const totalWithReceiptImage = items.filter((item) => Boolean(item.receiptImage)).length;

  return {
    metadata,
    openingBalance,
    nextPeriodBalance: openingBalance,
    proyek,
    mes,
    totalProyek,
    totalMes,
    totalCombinedExpense,
    totalPaidByFinance: totalCombinedExpense,
    totalAttachmentBoxes: proyek.items.length + mes.items.length,
    totalWithReceiptImage,
  };
}

export function inferScopeFromText(text: string): ExpenseScope {
  const normalized = ` ${text.toLowerCase()} `;
  for (const kw of MES_KEYWORDS) {
    if (normalized.includes(kw)) {
      return 'mes';
    }
  }
  return 'proyek';
}

export function classifyScopeFromKet(
  ketCode: string,
  category: string,
  memo: string
): ExpenseScope {
  const ketNorm = ketCode.trim().toUpperCase().replace(/\s+/g, ' ');
  // Explicit Mes / non-project KET codes like "K17 A", "K17A", "MES", "NON PROYEK"
  if (
    /^K\d+\s*A$/i.test(ketNorm) ||
    /\bMES\b/.test(ketNorm) ||
    /\bNON[-\s]?PROYEK\b/.test(ketNorm) ||
    /\bLUAR PROYEK\b/.test(ketNorm)
  ) {
    return 'mes';
  }
  // Explicit Project KET codes like "K17"
  if (/^K\d+$/i.test(ketNorm) || /\bPROYEK\b/.test(ketNorm)) {
    return 'proyek';
  }
  return inferScopeFromText(`${category} ${memo}`);
}

export function inferCategoryFromText(text: string, scope: ExpenseScope): string {
  const lower = text.toLowerCase();
  if (/listrik|token|pln|pdam|air bersih|wifi|internet/.test(lower)) {
    return 'Utilitas & Listrik';
  }
  if (/air minum|galon|aqua|makan|konsumsi|kopi|snack|gas lpg|tabung gas|beras/.test(lower)) {
    return scope === 'mes' ? 'Kebutuhan Harian Mes' : 'Konsumsi Lapangan';
  }
  if (/semen|pasir|batu|besi|kawat|paku|cat|pipa|kayu|triplek|material|keramik/.test(lower)) {
    return 'Material Proyek';
  }
  if (/bensin|solar|bbm|pertalite|pertamax|parkir|tol|transport|ojek|kurir|ongkir/.test(lower)) {
    return 'Transportasi & Logistik';
  }
  if (/tukang|upah|lembur|jasa|servis|perbaikan|las/.test(lower)) {
    return 'Upah & Jasa';
  }
  if (/sabun|sapu|pel|kebersihan|laundry|lampu|peralatan/.test(lower)) {
    return scope === 'mes' ? 'Perlengkapan & Kebersihan Mes' : 'Peralatan Kerja';
  }
  return scope === 'mes' ? 'Operasional Mes' : 'Operasional Proyek';
}

export function parseIndonesianAmount(raw: string): number | null {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return null;

  const rbMatch = cleaned.match(/^(?:rp\.?\s*)?(\d+(?:[.,]\d+)?)\s*(?:rb|ribu)$/i);
  if (rbMatch) {
    const num = Number.parseFloat(rbMatch[1].replace(',', '.'));
    return Number.isFinite(num) ? Math.round(num * 1000) : null;
  }

  const jtMatch = cleaned.match(/^(?:rp\.?\s*)?(\d+(?:[.,]\d+)?)\s*(?:jt|juta)$/i);
  if (jtMatch) {
    const num = Number.parseFloat(jtMatch[1].replace(',', '.'));
    return Number.isFinite(num) ? Math.round(num * 1_000_000) : null;
  }

  // Strip Rp, spaces, and Indonesian thousand dots, handle ,00 decimals
  let numericStr = cleaned.replace(/^rp\.?\s*/i, '').replace(/\s+/g, '');
  if (/,\d{1,2}$/.test(numericStr)) {
    numericStr = numericStr.replace(/,\d{1,2}$/, '');
  }
  numericStr = numericStr.replace(/\./g, '').replace(/,/g, '');
  if (!/^\d+$/.test(numericStr)) return null;

  const parsed = Number.parseInt(numericStr, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function parseIndonesianDate(raw: string): string | null {
  const s = raw.trim();
  // YYYY-MM-DD
  const isoMatch = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);
  if (dmyMatch) {
    const [, d, m, yRaw] = dmyMatch;
    const y = yRaw.length === 2 ? `20${yRaw}` : yRaw;
    const monthNum = Number.parseInt(m, 10);
    const dayNum = Number.parseInt(d, 10);
    if (monthNum >= 1 && monthNum <= 12 && dayNum >= 1 && dayNum <= 31) {
      return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }
  }

  // "10 Des 2026" or "10 Desember 2026"
  const textMatch = s.match(/^(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})$/);
  if (textMatch) {
    const [, d, monName, y] = textMatch;
    const month = MONTHS_ID[monName.toLowerCase()];
    if (month) {
      return `${y}-${month}-${d.padStart(2, '0')}`;
    }
  }

  return null;
}

function extractInlineDate(line: string): { date: string | null; rest: string } {
  const iso = line.match(/\b(\d{4}[-/]\d{1,2}[-/]\d{1,2})\b/);
  if (iso) {
    const parsed = parseIndonesianDate(iso[1]);
    if (parsed) return { date: parsed, rest: line.replace(iso[0], ' ').trim() };
  }

  const dmy = line.match(/\b(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})\b/);
  if (dmy) {
    const parsed = parseIndonesianDate(dmy[1]);
    if (parsed) return { date: parsed, rest: line.replace(dmy[0], ' ').trim() };
  }

  const monPattern = Object.keys(MONTHS_ID).join('|');
  const textRegex = new RegExp(`\\b(\\d{1,2}\\s+(?:${monPattern})\\s+\\d{4})\\b`, 'i');
  const textMatch = line.match(textRegex);
  if (textMatch) {
    const parsed = parseIndonesianDate(textMatch[1]);
    if (parsed) return { date: parsed, rest: line.replace(textMatch[0], ' ').trim() };
  }

  return { date: null, rest: line };
}

function extractInlineAmount(line: string): { amount: number | null; rest: string } {
  const patterns = [
    /(?:^|[\s|;,-])(rp\.?\s*\d{1,3}(?:[.\s]\d{3})*(?:,\d{1,2})?)\b/i,
    /(?:^|[\s|;,-])(rp\.?\s*\d+(?:[.,]\d+)?\s*(?:rb|ribu|jt|juta))\b/i,
    /(?:^|[\s|;,-])(\d+(?:[.,]\d+)?\s*(?:rb|ribu|jt|juta))\b/i,
    /(?:^|[\s|;,-])(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?)\b/,
    /[\s|;,-](\d{4,9})$/,
  ];

  for (const regex of patterns) {
    const match = line.match(regex);
    if (match) {
      const amount = parseIndonesianAmount(match[1]);
      if (amount !== null) {
        const idx = line.lastIndexOf(match[1]);
        const rest = `${line.slice(0, idx)} ${line.slice(idx + match[1].length)}`.trim();
        return { amount, rest };
      }
    }
  }

  return { amount: null, rest: line };
}

function extractInlineReference(line: string): { referenceNo: string | null; rest: string } {
  const refRegex = /\b((?:NOTA|INV|KW|REF|NO\.?)[-/:\s#]*[A-Z0-9-]{2,15})\b/i;
  const match = line.match(refRegex);
  if (match) {
    return {
      referenceNo: match[1].replace(/\s+/g, ' ').trim().toUpperCase(),
      rest: line.replace(match[0], ' ').replace(/[()]/g, ' ').trim(),
    };
  }
  return { referenceNo: null, rest: line };
}

/**
 * Splits raw spreadsheet/Notion TSV text into logical records, respecting quoted
 * multi-line cells such as `"KET: K17\nCount: 15"\tSelect\t...`.
 */
function splitLogicalRows(rawText: string): string[] {
  const rows: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < rawText.length; i += 1) {
    const ch = rawText[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
      current += ch;
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && rawText[i + 1] === '\n') {
        i += 1;
      }
      rows.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.length > 0) {
    rows.push(current);
  }
  return rows;
}

function isHeaderOrGroupSummaryRow(rowText: string, tabCols: string[] | null): boolean {
  const lower = rowText.toLowerCase().trim();
  if (!lower) return true;

  // Table header row: Date \t Spending/Income \t Category \t Payment Method \t Amount \t Memo \t KET
  if (
    tabCols &&
    tabCols.length >= 4 &&
    (lower.includes('date') || lower.includes('tanggal')) &&
    (lower.includes('amount') || lower.includes('nominal') || lower.includes('memo'))
  ) {
    return true;
  }

  // Notion/Airtable grouped summary rows: "KET: K17\nCount: 15" ... Select ... Sum: Rp3.661.500
  if (
    /^"?ket:\s*/i.test(lower) ||
    /\bsum:\s*rp/i.test(lower) ||
    (tabCols && tabCols.some((c) => c.trim().toLowerCase() === 'select') && tabCols.some((c) => /^count:\s*\d+/i.test(c.trim())))
  ) {
    return true;
  }

  return false;
}

export function parseBulkExpenses(
  rawText: string,
  defaultDate = '2026-12-01'
): BulkParseResult {
  const lines = splitLogicalRows(rawText);
  const items: ExpenseItem[] = [];
  const warnings: ParsedLineWarning[] = [];
  let skippedSummaryRows = 0;
  let seqProyek = 1;
  let seqMes = 1;

  lines.forEach((rawLine, index) => {
    const lineNumber = index + 1;
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    const tabCols = trimmed.includes('\t')
      ? trimmed.split('\t').map((c) => c.replace(/^"|"$/g, '').trim())
      : null;

    if (isHeaderOrGroupSummaryRow(trimmed, tabCols)) {
      skippedSummaryRows += 1;
      return;
    }

    // Structured 6- or 7-column Notion/Spreadsheet TSV:
    // Date | Spending/Income | Category | Payment Method | Amount | Memo | KET
    if (tabCols && tabCols.length >= 6) {
      const colDate = parseIndonesianDate(tabCols[0]);
      const colType = (tabCols[1] || '').toLowerCase();
      const colCategory = tabCols[2] || '';
      const colPayment = tabCols[3] || '';
      const colAmount = parseIndonesianAmount(tabCols[4] || '');
      const colMemo = tabCols[5] || '';
      const colKet = tabCols[6] || '';

      if (colDate && colAmount !== null && colMemo) {
        if (colType === 'income' || colType === 'pemasukan') {
          skippedSummaryRows += 1;
          return;
        }

        const scope = classifyScopeFromKet(colKet, colCategory, colMemo);
        const ketClean = colKet.trim().toUpperCase().replace(/\s+/g, '');
        const seq = scope === 'proyek' ? seqProyek++ : seqMes++;
        const refPrefix = ketClean || (scope === 'proyek' ? 'K17' : 'K17A');

        const inlineRef = extractInlineReference(colMemo).referenceNo;
        const resolvedRef = inlineRef || `${refPrefix}-${String(seq).padStart(2, '0')}`;

        items.push({
          id: `parsed-${Date.now()}-${lineNumber}-${seq}`,
          date: colDate,
          referenceNo: resolvedRef,
          description: colMemo,
          category: colCategory || inferCategoryFromText(colMemo, scope),
          amount: colAmount,
          scope,
          ketCode: colKet || undefined,
          paymentMethod: colPayment || undefined,
        });
        return;
      }
    }

    // Strip leading list bullet or numbering like "1. ", "- ", "* "
    const withoutBullet = trimmed.replace(/^(?:\d+[.)]\s+|[-*•]\s+)/, '').trim();
    if (!withoutBullet) return;

    const delimiter = withoutBullet.includes('|')
      ? '|'
      : withoutBullet.includes('\t')
        ? '\t'
        : withoutBullet.includes(';')
          ? ';'
          : null;

    let date: string | null = null;
    let amount: number | null = null;
    let referenceNo: string | null = null;
    let description = '';
    let category = '';
    let explicitScope: ExpenseScope | null = null;
    let ketCode: string | undefined;

    if (delimiter) {
      const parts = withoutBullet
        .split(delimiter)
        .map((p) => p.trim())
        .filter(Boolean);

      const leftoverParts: string[] = [];
      for (const part of parts) {
        const lowerPart = part.toLowerCase();
        if (lowerPart === 'proyek' || lowerPart === 'project') {
          explicitScope = 'proyek';
          continue;
        }
        if (
          lowerPart === 'mes' ||
          lowerPart === 'mess' ||
          lowerPart === 'non-proyek' ||
          lowerPart === 'di luar proyek'
        ) {
          explicitScope = 'mes';
          continue;
        }
        if (/^K\d+(\s*A)?$/i.test(part)) {
          ketCode = part.toUpperCase();
          explicitScope = classifyScopeFromKet(part, '', '');
          continue;
        }
        if (!date) {
          const parsedDate = parseIndonesianDate(part);
          if (parsedDate) {
            date = parsedDate;
            continue;
          }
        }
        if (amount === null) {
          const parsedAmt = parseIndonesianAmount(part);
          if (parsedAmt !== null) {
            amount = parsedAmt;
            continue;
          }
        }
        if (!referenceNo && /^(?:NOTA|INV|KW|REF|NO)[-/:\s#]*[A-Z0-9-]+$/i.test(part)) {
          referenceNo = part.toUpperCase();
          continue;
        }
        leftoverParts.push(part);
      }

      if (leftoverParts.length >= 2) {
        description = leftoverParts[0];
        category = leftoverParts[1];
      } else if (leftoverParts.length === 1) {
        description = leftoverParts[0];
      }
    } else {
      const dateRes = extractInlineDate(withoutBullet);
      date = dateRes.date;
      const amtRes = extractInlineAmount(dateRes.rest);
      amount = amtRes.amount;
      const refRes = extractInlineReference(amtRes.rest);
      referenceNo = refRes.referenceNo;
      description = refRes.rest
        .replace(/^[-–—:,\s]+|[-–—:,\s]+$/g, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
    }

    if (amount === null) {
      warnings.push({
        lineNumber,
        rawLine: trimmed,
        reason: 'Nominal rupiah tidak ditemukan pada baris ini.',
      });
      return;
    }

    if (!description) {
      warnings.push({
        lineNumber,
        rawLine: trimmed,
        reason: 'Keterangan pengeluaran tidak ditemukan.',
      });
      return;
    }

    const scope: ExpenseScope = explicitScope ?? inferScopeFromText(withoutBullet);
    const resolvedCategory = category || inferCategoryFromText(description, scope);
    const resolvedDate = date ?? defaultDate;
    const seq = scope === 'proyek' ? seqProyek++ : seqMes++;
    const resolvedRef =
      referenceNo || `NT-${scope === 'proyek' ? 'PRY' : 'MES'}-${String(seq).padStart(3, '0')}`;

    items.push({
      id: `parsed-${Date.now()}-${lineNumber}-${seq}`,
      date: resolvedDate,
      referenceNo: resolvedRef,
      description,
      category: resolvedCategory,
      amount,
      scope,
      ketCode,
    });
  });

  return { items, warnings, skippedSummaryRows };
}
