import { useAppStore } from '../stores/app-store';
import { fmtCurrency, fmtPercent } from '../lib/formatters';
import { isRisky, isDelayed, isNotBilled } from '../lib/risk-engine';
import { KPICard, StatusBadge, RiskBadge, EmptyState, insightIconMap, insightColorMap } from '../components/ui';
import {
  Shield, Clock, TrendingDown, CreditCard, Zap, Lightbulb, AlertTriangle,
} from 'lucide-react';

export function InsightsPage() {
  const { projects, insights } = useAppStore();

  if (!projects.length) return <EmptyState icon={Lightbulb} title="No data" description="Import PMO data to generate insights." />;

  const risky = projects.filter(isRisky);
  const delayed = projects.filter(isDelayed);
  const lowGP = projects.filter(p => p.gpPercent > 0 && p.gpPercent < 0.15 && p.status !== 'Completed');
  const unbilled = projects.filter(p => isNotBilled(p) && p.status !== 'Completed');

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-white">Insights & Risk Analysis</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KPICard icon={Shield} label="Risky" value={risky.length} color="red" />
        <KPICard icon={Clock} label="Delayed" value={delayed.length} color="amber" />
        <KPICard icon={TrendingDown} label="Low GP (<15%)" value={lowGP.length} color="violet" />
        <KPICard icon={CreditCard} label="Unbilled" value={unbilled.length} color="cyan" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* AI Alerts */}
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
            <Zap size={15} className="text-amber-400" />AI Alerts ({insights.length})
          </h3>
          {!insights.length ? (
            <div className="text-xs text-slate-500 py-6 text-center">All clear — no alerts.</div>
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
              {insights.map((ins, i) => {
                const Ic = insightIconMap[ins.icon] || AlertTriangle;
                return (
                  <div key={i} className={`flex items-start gap-3 p-3 rounded-xl border ${insightColorMap[ins.type]}`}>
                    <Ic size={16} className="mt-0.5 flex-shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold">{ins.text}</div>
                      <div className="text-[10px] opacity-70 mt-0.5 line-clamp-2">{ins.details}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Risk Register */}
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
            <Shield size={15} className="text-red-400" />Risk Register ({risky.length})
          </h3>
          {!risky.length ? (
            <div className="text-xs text-slate-500 py-6 text-center">No risky projects.</div>
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
              {risky.map(p => (
                <div key={p.id} className="bg-red-500/5 border border-red-500/20 rounded-xl p-3">
                  <div className="flex items-center justify-between mb-1 gap-2">
                    <span className="text-sm font-semibold text-white truncate">{p.name}</span>
                    <StatusBadge status={p.status} />
                  </div>
                  <div className="text-xs text-slate-400 mb-1">PIC: {p.pic} | {p.location}</div>
                  <RiskBadge project={p} />
                  <div className="flex flex-wrap gap-x-3 mt-2 text-[10px] text-slate-500">
                    <span>Progress: {fmtPercent(p.progress)}</span>
                    <span>GP: {fmtCurrency(p.grossProfit)}</span>
                    <span>GP%: {fmtPercent(p.gpPercent)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
