import { useState, useRef } from 'react';
import { useAppStore } from '../stores/app-store';
import { parseExcelBuffer } from '../services/excel-parser';
import { fmtCurrency, fmtPercent } from '../lib/formatters';
import { StatusBadge } from '../components/ui';
import type { Project } from '../lib/types';
import {
  FileSpreadsheet, Upload, CheckCircle2, RefreshCw,
  AlertTriangle, Trash2,
} from 'lucide-react';

interface PreviewData {
  fileName: string;
  rowsImported: number;
  rowsSkipped: number;
  warnings: string[];
  batchId: string;
  projects: Omit<Project, 'id' | 'createdAt'>[];
}

export function UploadPage() {
  const { projects, importLogs, addProjects, clearProjects } = useAppStore();
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [imported, setImported] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const processFile = async (file: File) => {
    setError(null);
    setLoading(true);
    try {
      const buffer = await file.arrayBuffer();
      const result = parseExcelBuffer(buffer, file.name);

      if (!result.success) {
        setError(result.warnings.join('; ') || 'Failed to parse file.');
        setLoading(false);
        return;
      }

      setPreview({
        fileName: file.name,
        rowsImported: result.rowsImported,
        rowsSkipped: result.rowsSkipped,
        warnings: result.warnings,
        batchId: result.batchId,
        projects: result.projects,
      });
    } catch (err: any) {
      setError(err.message || 'Upload error');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file && (file.name.endsWith('.xlsx') || file.name.endsWith('.xls'))) {
      processFile(file);
    } else {
      setError('Please drop an Excel file (.xlsx)');
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  };

  const confirmImport = () => {
    if (!preview) return;
    addProjects(preview.projects, preview.fileName, preview.batchId);
    setImported(true);
  };

  const handleClear = () => {
    if (!confirm('Clear all project data? This cannot be undone.')) return;
    clearProjects();
    reset();
  };

  const reset = () => { setPreview(null); setImported(false); setError(null); };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Data Import</h1>
          <p className="text-sm text-slate-400 mt-1">{projects.length} projects loaded</p>
        </div>
        {projects.length > 0 && (
          <button onClick={handleClear}
            className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 rounded-xl text-xs text-red-400 font-semibold inline-flex items-center gap-2">
            <Trash2 size={14} />Clear All Data
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle size={16} className="text-red-400 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-red-400">{error}</div>
        </div>
      )}

      <input ref={fileRef} type="file" accept=".xlsx,.xls" onChange={handleFileChange} className="hidden" />

      {/* Upload zone */}
      {!preview && !imported && (
        <div
          onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}
          className={`border-2 border-dashed rounded-2xl p-12 text-center transition-colors cursor-pointer ${
            dragActive ? 'border-indigo-500 bg-indigo-500/5' : 'border-slate-600/50 bg-slate-800/40'
          }`}
          onClick={() => fileRef.current?.click()}
        >
          <div className="mx-auto w-16 h-16 bg-indigo-500/10 rounded-2xl flex items-center justify-center mb-4">
            {loading ? <RefreshCw size={32} className="text-indigo-400 animate-spin" /> : <FileSpreadsheet size={32} className="text-indigo-400" />}
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">
            {loading ? 'Processing...' : dragActive ? 'Drop here' : 'Upload PMO Excel File'}
          </h3>
          <p className="text-sm text-slate-400 mb-6 max-w-md mx-auto">
            Drag & drop your .xlsx file here, or click to browse.
            The system will parse, normalize, and validate all project data.
          </p>
          {!loading && (
            <button onClick={(e) => { e.stopPropagation(); fileRef.current?.click(); }}
              className="px-6 py-3 bg-indigo-500 hover:bg-indigo-600 rounded-xl text-white font-semibold inline-flex items-center gap-2">
              <Upload size={16} />Browse Files
            </button>
          )}
          <p className="text-xs text-slate-500 mt-4">Supports .xlsx files up to 10MB</p>
        </div>
      )}

      {/* Preview */}
      {preview && !imported && (
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-6 space-y-4">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <FileSpreadsheet size={18} className="text-indigo-400" />
            Preview: {preview.fileName}
          </h3>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-700/30">
              <div className="text-2xl font-bold text-white">{preview.rowsImported + preview.rowsSkipped}</div>
              <div className="text-xs text-slate-500">Total Rows</div>
            </div>
            <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-700/30">
              <div className="text-2xl font-bold text-emerald-400">{preview.rowsImported}</div>
              <div className="text-xs text-slate-500">Valid Records</div>
            </div>
            <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-700/30">
              <div className="text-2xl font-bold text-amber-400">{preview.rowsSkipped}</div>
              <div className="text-xs text-slate-500">Skipped</div>
            </div>
          </div>

          {preview.warnings.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-amber-400 uppercase mb-2">Info</h4>
              {preview.warnings.slice(0, 5).map((w, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-amber-400/80 mb-1">
                  <AlertTriangle size={12} className="mt-0.5 flex-shrink-0" />{w}
                </div>
              ))}
            </div>
          )}

          {preview.projects.length > 0 && (
            <div className="overflow-x-auto bg-slate-900/40 rounded-xl border border-slate-700/30">
              <table className="w-full text-xs min-w-[450px]">
                <thead>
                  <tr className="border-b border-slate-700/40">
                    {['Project', 'PIC', 'Status', 'Progress', 'Revenue', 'GP'].map(h => (
                      <th key={h} className="text-left px-3 py-2 text-slate-500">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.projects.slice(0, 5).map((p, i) => (
                    <tr key={i} className="border-b border-slate-800/30">
                      <td className="px-3 py-2 text-white">{p.name}</td>
                      <td className="px-3 py-2 text-slate-400">{p.pic}</td>
                      <td className="px-3 py-2"><StatusBadge status={p.status} /></td>
                      <td className="px-3 py-2 text-slate-300">{fmtPercent(p.progress)}</td>
                      <td className="px-3 py-2 text-slate-300">{fmtCurrency(p.revenue)}</td>
                      <td className="px-3 py-2 text-emerald-400">{fmtCurrency(p.grossProfit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex gap-3">
            <button onClick={confirmImport}
              className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 rounded-xl text-white font-semibold inline-flex items-center gap-2">
              <CheckCircle2 size={16} />Confirm Import ({preview.rowsImported} records)
            </button>
            <button onClick={reset} className="px-6 py-3 bg-slate-700 hover:bg-slate-600 rounded-xl text-white font-semibold">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Success */}
      {imported && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-8 text-center">
          <CheckCircle2 size={48} className="text-emerald-400 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">Import Successful!</h3>
          <p className="text-sm text-slate-400">{preview?.rowsImported} records imported from {preview?.fileName}</p>
          <p className="text-xs text-slate-500 mt-1">All dashboards, analytics, and AI assistant updated.</p>
          <button onClick={reset} className="mt-4 px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-xl text-sm text-white">
            Upload Another
          </button>
        </div>
      )}

      {/* Import History */}
      {importLogs.length > 0 && (
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white mb-3">Import History</h3>
          <div className="space-y-2">
            {importLogs.slice(0, 5).map(log => (
              <div key={log.id} className="flex items-center justify-between bg-slate-900/40 rounded-xl p-3 border border-slate-700/30">
                <div>
                  <div className="text-sm text-white">{log.fileName}</div>
                  <div className="text-[10px] text-slate-500">{log.createdAt} • {log.rowsImported} imported</div>
                </div>
                <span className="px-2 py-1 bg-emerald-500/10 text-emerald-400 text-[10px] rounded-full border border-emerald-500/20">
                  {log.batchId.slice(-8)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
