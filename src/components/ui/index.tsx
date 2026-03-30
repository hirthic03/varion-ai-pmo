import type { Project } from '../../lib/types';
import { getRiskFlags } from '../../lib/risk-engine';
import {
  Inbox, FolderKanban, AlertTriangle, TrendingUp, TrendingDown,
  DollarSign, Users, Clock, CreditCard, Shield, Activity, Target,
  AlertCircle, Zap, type LucideIcon,
} from 'lucide-react';

/* ─── Status Badge ─── */
export function StatusBadge({ status }: { status: string }) {
  const m: Record<string, string> = {
    Completed: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    'In Progress': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    Pending: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  };
  return (
    <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${m[status] || m.Pending}`}>
      {status}
    </span>
  );
}

/* ─── Risk Badge ─── */
export function RiskBadge({ project }: { project: Project }) {
  const flags = getRiskFlags(project);
  if (!flags.length) return null;
  return (
    <div className="flex gap-1 flex-wrap mt-0.5">
      {flags.map(r => (
        <span key={r} className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-500/20 text-red-400 border border-red-500/30">
          {r}
        </span>
      ))}
    </div>
  );
}

/* ─── Progress Bar ─── */
export function ProgressBar({ value, showLabel = true, size = 'sm' }: { value: number; showLabel?: boolean; size?: 'sm' | 'md' }) {
  const h = size === 'md' ? 'h-2' : 'h-1.5';
  const color = value < 0.3 ? '#ef4444' : value < 0.7 ? '#f59e0b' : '#10b981';
  return (
    <div className="flex items-center gap-2">
      <div className={`flex-1 min-w-[60px] ${h} bg-slate-700 rounded-full overflow-hidden`}>
        <div className={`${h} rounded-full transition-all duration-500`}
          style={{ width: `${Math.min(value * 100, 100)}%`, background: color }} />
      </div>
      {showLabel && <span className="text-xs text-slate-300 tabular-nums w-12 text-right">{(value * 100).toFixed(1)}%</span>}
    </div>
  );
}

/* ─── KPI Card ─── */
type KPIColor = 'indigo' | 'cyan' | 'emerald' | 'amber' | 'red' | 'violet';

const kpiGrad: Record<KPIColor, string> = {
  indigo: 'from-indigo-500/20 to-indigo-600/10 border-indigo-500/20',
  cyan: 'from-cyan-500/20 to-cyan-600/10 border-cyan-500/20',
  emerald: 'from-emerald-500/20 to-emerald-600/10 border-emerald-500/20',
  amber: 'from-amber-500/20 to-amber-600/10 border-amber-500/20',
  red: 'from-red-500/20 to-red-600/10 border-red-500/20',
  violet: 'from-violet-500/20 to-violet-600/10 border-violet-500/20',
};
const kpiIcon: Record<KPIColor, string> = {
  indigo: 'text-indigo-400', cyan: 'text-cyan-400', emerald: 'text-emerald-400',
  amber: 'text-amber-400', red: 'text-red-400', violet: 'text-violet-400',
};

export function KPICard({ icon: Icon, label, value, sub, color = 'indigo' }: {
  icon: LucideIcon; label: string; value: string | number; sub?: string; color?: KPIColor;
}) {
  return (
    <div className={`bg-gradient-to-br ${kpiGrad[color]} border rounded-2xl p-4 sm:p-5 backdrop-blur-sm hover:-translate-y-0.5 hover:shadow-lg transition-transform`}>
      <div className="mb-3">
        <div className={`p-2 rounded-xl bg-white/5 inline-flex ${kpiIcon[color]}`}>
          <Icon size={18} />
        </div>
      </div>
      <div className="text-xl sm:text-2xl font-bold text-white tracking-tight">{value}</div>
      <div className="text-[11px] text-slate-400 mt-1">{label}</div>
      {sub && <div className="text-[10px] text-slate-500 mt-0.5">{sub}</div>}
    </div>
  );
}

/* ─── Empty State ─── */
export function EmptyState({ icon: Icon = Inbox, title = 'No data', description = '' }: {
  icon?: LucideIcon; title?: string; description?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-14 h-14 rounded-2xl bg-slate-800/60 border border-slate-700/50 flex items-center justify-center mb-4">
        <Icon size={24} className="text-slate-500" />
      </div>
      <h3 className="text-sm font-semibold text-slate-300 mb-1">{title}</h3>
      <p className="text-xs text-slate-500 max-w-xs">{description}</p>
    </div>
  );
}

/* ─── Insight icon map ─── */
export const insightIconMap: Record<string, LucideIcon> = {
  AlertTriangle, TrendingDown, AlertCircle, CreditCard, Clock, Users, Activity, Target,
};
export const insightColorMap: Record<string, string> = {
  danger: 'bg-red-500/10 border-red-500/20 text-red-400',
  warning: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
  info: 'bg-blue-500/10 border-blue-500/20 text-blue-400',
};
