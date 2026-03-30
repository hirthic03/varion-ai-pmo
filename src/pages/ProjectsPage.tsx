import { useState, useMemo } from 'react';
import { useAppStore } from '../stores/app-store';
import { fmtCurrency, fmtPercent } from '../lib/formatters';
import { isRisky } from '../lib/risk-engine';
import { StatusBadge, RiskBadge, ProgressBar, EmptyState } from '../components/ui';
import { Search, FolderKanban } from 'lucide-react';
import type { Project } from '../lib/types';

export function ProjectsPage() {
  const { projects, setSelectedProject } = useAppStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortField, setSortField] = useState<keyof Project>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const filtered = useMemo(() => {
    let arr = [...projects];
    if (search) {
      const q = search.toLowerCase();
      arr = arr.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.pic.toLowerCase().includes(q) ||
        p.soNumber.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q)
      );
    }
    if (statusFilter !== 'All') arr = arr.filter(p => p.status === statusFilter);
    arr.sort((a, b) => {
      const va = a[sortField];
      const vb = b[sortField];
      const aVal = typeof va === 'string' ? va.toLowerCase() : (va ?? 0);
      const bVal = typeof vb === 'string' ? vb.toLowerCase() : (vb ?? 0);
      if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return arr;
  }, [projects, search, statusFilter, sortField, sortDir]);

  const handleSort = (field: keyof Project) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const totalRev = filtered.reduce((s, p) => s + (p.revenue || 0), 0);
  const totalGP = filtered.reduce((s, p) => s + (p.grossProfit || 0), 0);
  const ipArr = filtered.filter(p => p.status === 'In Progress');
  const avgProg = ipArr.length > 0 ? ipArr.reduce((s, p) => s + p.progress, 0) / ipArr.length : 0;

  if (!projects.length) {
    return <EmptyState icon={FolderKanban} title="No projects loaded" description="Import PMO data from Data Import." />;
  }

  const cols: [keyof Project, string][] = [
    ['name', 'Project'], ['pic', 'PIC'], ['status', 'Status'], ['progress', 'Progress'],
    ['revenue', 'Revenue'], ['grossProfit', 'GP'], ['gpPercent', 'GP%'], ['location', 'Location'],
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-white">Projects</h1>
        <p className="text-sm text-slate-400 mt-1">{filtered.length} of {projects.length}</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-xl p-3">
          <div className="text-[10px] text-slate-500 uppercase">Revenue</div>
          <div className="text-lg font-bold text-white">{fmtCurrency(totalRev)}</div>
        </div>
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-xl p-3">
          <div className="text-[10px] text-slate-500 uppercase">GP</div>
          <div className="text-lg font-bold text-emerald-400">{fmtCurrency(totalGP)}</div>
        </div>
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-xl p-3">
          <div className="text-[10px] text-slate-500 uppercase">Avg Progress</div>
          <div className="text-lg font-bold text-cyan-400">{fmtPercent(avgProg)}</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search projects, PIC, SO, location..."
            className="w-full bg-slate-800/60 border border-slate-700/50 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          />
        </div>
        {['All', 'In Progress', 'Completed', 'Pending'].map(s => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              statusFilter === s
                ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                : 'bg-slate-800/40 text-slate-400 border border-slate-700/50 hover:bg-slate-800/80'
            }`}>
            {s}
          </button>
        ))}
      </div>

      {!filtered.length ? (
        <EmptyState title="No matching projects" description="Adjust your search or filters." />
      ) : (
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[750px]">
              <thead>
                <tr className="border-b border-slate-700/50">
                  {cols.map(([key, label]) => (
                    <th key={key} onClick={() => handleSort(key)}
                      className="text-left px-4 py-3 text-[10px] uppercase tracking-wider text-slate-500 font-semibold cursor-pointer hover:text-slate-300 select-none whitespace-nowrap">
                      {label} {sortField === key && (sortDir === 'asc' ? '↑' : '↓')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p.id} onClick={() => setSelectedProject(p)}
                    className={`border-b border-slate-800/50 cursor-pointer transition-colors hover:bg-slate-800/60 ${isRisky(p) ? 'bg-red-500/[0.03]' : ''}`}>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-white text-sm">{p.name}</div>
                      <div className="text-[10px] text-slate-500">{p.soNumber}</div>
                      <RiskBadge project={p} />
                    </td>
                    <td className="px-4 py-3 text-slate-300 text-xs">{p.pic}</td>
                    <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                    <td className="px-4 py-3 w-36"><ProgressBar value={p.progress} /></td>
                    <td className="px-4 py-3 text-slate-300 text-xs tabular-nums">{fmtCurrency(p.revenue)}</td>
                    <td className={`px-4 py-3 text-xs font-semibold tabular-nums ${p.grossProfit < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                      {fmtCurrency(p.grossProfit)}
                    </td>
                    <td className={`px-4 py-3 text-xs font-semibold tabular-nums ${p.gpPercent < 0.15 ? 'text-amber-400' : 'text-slate-300'}`}>
                      {fmtPercent(p.gpPercent)}
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs">{p.location}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
