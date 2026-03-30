import { useState } from 'react';
import { useAppStore } from '../stores/app-store';
import { fmtCurrency } from '../lib/formatters';
import {
  FileDown, FileSpreadsheet, FileText, CheckCircle2, AlertTriangle, RefreshCw,
} from 'lucide-react';

export function ExportPage() {
  const { projects, analytics, exportPdf, exportExcel } = useAppStore();
  const [exporting, setExporting] = useState<string | null>(null);
  const [lastExport, setLastExport] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleExport = (type: 'pdf' | 'excel') => {
    if (!projects.length) { setError('No data to export. Import data first.'); return; }
    setError(null);
    setExporting(type);
    try {
      if (type === 'pdf') exportPdf('PMO Project Report');
      else exportExcel();
      setLastExport(type === 'pdf' ? 'PDF' : 'Excel');
    } catch (err: any) {
      setError(err.message || 'Export failed');
    } finally {
      setTimeout(() => setExporting(null), 500);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Export Center</h1>
        <p className="text-sm text-slate-400 mt-1">Export reports and data</p>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle size={16} className="text-red-400 mt-0.5" />
          <div className="text-sm text-red-400">{error}</div>
        </div>
      )}

      {lastExport && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 flex items-start gap-3">
          <CheckCircle2 size={16} className="text-emerald-400 mt-0.5" />
          <div className="text-sm text-emerald-400 font-semibold">{lastExport} downloaded successfully!</div>
        </div>
      )}

      <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-white mb-3">Data Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-700/30">
            <div className="text-xl font-bold text-white">{analytics.totalProjects}</div>
            <div className="text-xs text-slate-500">Projects</div>
          </div>
          <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-700/30">
            <div className="text-xl font-bold text-cyan-400">{fmtCurrency(analytics.totalRevenue)}</div>
            <div className="text-xs text-slate-500">Revenue</div>
          </div>
          <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-700/30">
            <div className="text-xl font-bold text-emerald-400">{fmtCurrency(analytics.totalGP)}</div>
            <div className="text-xs text-slate-500">GP</div>
          </div>
          <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-700/30">
            <div className="text-xl font-bold text-red-400">{analytics.riskyCount}</div>
            <div className="text-xs text-slate-500">At Risk</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-red-500/10 rounded-xl flex items-center justify-center flex-shrink-0">
              <FileText size={24} className="text-red-400" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-white">PDF Report</h3>
              <p className="text-sm text-slate-400 mt-1">
                Professional A4 landscape report with KPIs and full project table.
              </p>
              <ul className="mt-3 space-y-1 text-xs text-slate-500">
                <li>• Executive summary with financial KPIs</li>
                <li>• Complete project table with GP highlighting</li>
                <li>• Professional header and page numbers</li>
              </ul>
              <button onClick={() => handleExport('pdf')}
                disabled={exporting === 'pdf' || !projects.length}
                className="mt-4 px-5 py-2.5 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 rounded-xl text-red-400 font-semibold text-sm disabled:opacity-40 inline-flex items-center gap-2">
                {exporting === 'pdf' ? <RefreshCw size={14} className="animate-spin" /> : <FileDown size={14} />}
                Download PDF
              </button>
            </div>
          </div>
        </div>

        <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center flex-shrink-0">
              <FileSpreadsheet size={24} className="text-emerald-400" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-white">Excel Export</h3>
              <p className="text-sm text-slate-400 mt-1">
                Full dataset with all 19 columns plus a summary sheet.
              </p>
              <ul className="mt-3 space-y-1 text-xs text-slate-500">
                <li>• Projects sheet with complete data</li>
                <li>• Summary sheet with KPI calculations</li>
                <li>• Formatted column widths</li>
              </ul>
              <button onClick={() => handleExport('excel')}
                disabled={exporting === 'excel' || !projects.length}
                className="mt-4 px-5 py-2.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 rounded-xl text-emerald-400 font-semibold text-sm disabled:opacity-40 inline-flex items-center gap-2">
                {exporting === 'excel' ? <RefreshCw size={14} className="animate-spin" /> : <FileDown size={14} />}
                Download Excel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
