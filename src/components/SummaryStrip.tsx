import React from 'react';
import type { UnifiedReportSummary } from '../types/report';
import { formatRupiah } from '../utils/expenseLogic';

interface SummaryStripProps {
  summary: UnifiedReportSummary;
}

export const SummaryStrip: React.FC<SummaryStripProps> = ({ summary }) => {
  return (
    <section
      id="ringkasan-section"
      aria-label="Ringkasan Keuangan 3-in-1"
      className="bg-white border border-slate-200 rounded-lg overflow-hidden grid grid-cols-2 lg:grid-cols-4"
    >
      <div className="p-3.5 sm:p-5 border-b border-r lg:border-b-0 border-slate-200">
        <div className="text-[11px] sm:text-xs font-medium text-slate-500">
          Saldo Awal Kas · Dana Tetap
        </div>
        <div
          data-testid="summary-opening-balance"
          className="mt-1 sm:mt-1.5 text-base sm:text-xl lg:text-2xl font-semibold font-mono tabular-nums text-slate-900 truncate"
        >
          {formatRupiah(summary.openingBalance)}
        </div>
        <p className="mt-1 text-[11px] sm:text-xs text-slate-500 leading-snug">
          {summary.openingBalance === 0
            ? 'Nol Rupiah · Reimburse penuh'
            : `Saldo tetap ${formatRupiah(summary.nextPeriodBalance)}`}
        </p>
      </div>

      <div className="p-3.5 sm:p-5 border-b lg:border-b-0 lg:border-r border-slate-200">
        <div className="text-[11px] sm:text-xs font-medium text-slate-500">
          Laporan 1 · Proyek
        </div>
        <div
          data-testid="summary-total-proyek"
          className="mt-1 sm:mt-1.5 text-base sm:text-xl lg:text-2xl font-semibold font-mono tabular-nums text-slate-900 truncate"
        >
          {formatRupiah(summary.totalProyek)}
        </div>
        <p className="mt-1 text-[11px] sm:text-xs text-slate-500 leading-snug">
          {summary.proyek.items.length} item · {summary.proyek.attachmentPages.length} hal. nota
        </p>
      </div>

      <div className="p-3.5 sm:p-5 border-r border-slate-200">
        <div className="text-[11px] sm:text-xs font-medium text-slate-500">
          Laporan 2 · Di Luar Proyek
        </div>
        <div
          data-testid="summary-total-mes"
          className="mt-1 sm:mt-1.5 text-base sm:text-xl lg:text-2xl font-semibold font-mono tabular-nums text-slate-900 truncate"
        >
          {formatRupiah(summary.totalMes)}
        </div>
        <p className="mt-1 text-[11px] sm:text-xs text-slate-500 leading-snug">
          {summary.mes.items.length} item · {summary.mes.attachmentPages.length} hal. nota
        </p>
      </div>

      <div className="p-3.5 sm:p-5 bg-[#EBF4FC]/60">
        <div className="text-[11px] sm:text-xs font-semibold text-[#0F4C81] truncate">
          Dibayarkan {summary.metadata.financeName.split('(')[0].trim()}
        </div>
        <div
          data-testid="summary-total-reimburse"
          className="mt-1 sm:mt-1.5 text-base sm:text-xl lg:text-2xl font-bold font-mono tabular-nums text-[#0F4C81] truncate"
        >
          {formatRupiah(summary.totalPaidByFinance)}
        </div>
        <p className="mt-1 text-[11px] sm:text-xs text-slate-700 leading-snug">
          {summary.openingBalance === 0
            ? 'Total reimburse ke kantor'
            : `Saldo tetap ${formatRupiah(summary.nextPeriodBalance)}`}
        </p>
      </div>
    </section>
  );
};
