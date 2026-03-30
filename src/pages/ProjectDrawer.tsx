import type { Project } from '../lib/types';
import { fmtCurrency, fmtPercent } from '../lib/formatters';
import { StatusBadge, RiskBadge, ProgressBar } from '../components/ui';
import {
  X, Hash, User, MapPin, Calendar, CreditCard, DollarSign,
  TrendingUp, Percent, Users, Briefcase,
} from 'lucide-react';

export function ProjectDrawer({ project, onClose }: { project: Project; onClose: () => void }) {
  const fields: [string, string, typeof Hash][] = [
    ['SO Number', project.soNumber, Hash],
    ['PIC', project.pic, User],
    ['Location', project.location, MapPin],
    ['Start Date', project.startDate || '–', Calendar],
    ['End Date', project.endDate || 'TBC', Calendar],
    ['PO Value', fmtCurrency(project.poValue), CreditCard],
    ['Actual Cost', fmtCurrency(project.actualCost), DollarSign],
    ['Gross Profit', fmtCurrency(project.grossProfit), TrendingUp],
    ['GP %', fmtPercent(project.gpPercent), Percent],
    ['Technicians', project.technicians || '–', Users],
    ['Revenue', fmtCurrency(project.revenue), Briefcase],
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-lg bg-slate-900 border-l border-slate-700 overflow-y-auto animate-slide-in"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6">
          <div className="flex items-start justify-between mb-5">
            <div className="flex-1 min-w-0 mr-3">
              <h2 className="text-xl font-bold text-white truncate">{project.name}</h2>
              <div className="text-xs text-slate-500 mt-0.5">{project.soNumber}</div>
            </div>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-800 text-slate-400">
              <X size={20} />
            </button>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              <StatusBadge status={project.status} />
              <RiskBadge project={project} />
            </div>

            <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
              <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-2">Progress</div>
              <ProgressBar value={project.progress} size="md" />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {fields.map(([label, value, Icon]) => (
                <div key={label} className="bg-slate-800/50 rounded-xl p-3 border border-slate-700/50">
                  <div className="flex items-center gap-1.5 text-slate-500 text-[10px] uppercase tracking-wider mb-1">
                    <Icon size={11} />{label}
                  </div>
                  <div className={`text-sm font-semibold ${
                    label === 'Gross Profit' && project.grossProfit < 0 ? 'text-red-400' :
                    label === 'GP %' && project.gpPercent < 0.15 ? 'text-amber-400' : 'text-white'
                  }`}>{value}</div>
                </div>
              ))}
            </div>

            {project.scope && (
              <div className="bg-slate-800/50 rounded-xl p-3 border border-slate-700/50">
                <div className="text-[10px] uppercase text-slate-500 mb-1">Scope</div>
                <div className="text-sm text-slate-300">{project.scope}</div>
              </div>
            )}
            {project.subcontractors && project.subcontractors !== 'NA' && (
              <div className="bg-slate-800/50 rounded-xl p-3 border border-slate-700/50">
                <div className="text-[10px] uppercase text-slate-500 mb-1">Subcontractors</div>
                <div className="text-sm text-slate-300">{project.subcontractors}</div>
              </div>
            )}
            {project.remark && project.remark !== '-' && project.remark !== 'NA' && (
              <div className="bg-slate-800/50 rounded-xl p-3 border border-slate-700/50">
                <div className="text-[10px] uppercase text-slate-500 mb-1">Remarks</div>
                <div className="text-sm text-slate-300 whitespace-pre-wrap">{project.remark}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
