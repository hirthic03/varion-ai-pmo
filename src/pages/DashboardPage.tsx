import { useAppStore } from '../stores/app-store';
import { fmtCurrency, fmtPercent } from '../lib/formatters';
import { isDelayed, isNotBilled, isRisky, getPICProjects } from '../lib/risk-engine';
import { KPICard, EmptyState, insightIconMap, insightColorMap } from '../components/ui';
import {
  FolderKanban, DollarSign, TrendingUp, AlertTriangle, CreditCard, Shield,
  Users, Zap, MapPin, PieChart as PieIcon, BarChart3,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';

const TT = { background: '#1e293b', border: '1px solid #334155', borderRadius: 12, color: '#f8fafc', fontSize: 12 };

export function DashboardPage() {
  const { projects, settings, insights, analytics } = useAppStore();

  if (!projects.length) return <EmptyState icon={BarChart3} title="No project data" description="Upload PMO Excel from the Data Import page." />;

  const active = projects.filter(p => p.status !== 'Completed');
  const completed = projects.filter(p => p.status === 'Completed');
  const inProgress = projects.filter(p => p.status === 'In Progress');
  const pending = projects.filter(p => p.status === 'Pending');
  const delayed = projects.filter(isDelayed);
  const unbilled = active.filter(isNotBilled);
  const risky = projects.filter(isRisky);

  const statusData = [
    { name: 'Done', value: completed.length },
    { name: 'Active', value: inProgress.length },
    { name: 'Pending', value: pending.length },
  ];

  const picMap = getPICProjects(projects);
  const picData = Object.entries(picMap).map(([name, pjs]) => ({
    name, active: pjs.filter(p => p.status !== 'Completed').length,
    completed: pjs.filter(p => p.status === 'Completed').length,
  })).sort((a, b) => (b.active + b.completed) - (a.active + a.completed));

  const topGP = [...projects].filter(p => p.grossProfit > 0)
    .sort((a, b) => b.grossProfit - a.grossProfit).slice(0, 6)
    .map(p => ({ name: p.name.length > 16 ? p.name.slice(0, 16) + '…' : p.name, gp: p.grossProfit / 1e6 }));

  const locMap: Record<string, { name: string; rev: number }> = {};
  projects.forEach(p => {
    const l = p.location || 'Unknown';
    if (!locMap[l]) locMap[l] = { name: l, rev: 0 };
    locMap[l].rev += p.revenue || 0;
  });
  const locArr = Object.values(locMap).sort((a, b) => b.rev - a.rev).slice(0, 6);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold text-white">PMO Intelligence Dashboard</h1>
          <p className="text-sm text-slate-400 mt-1">Real-time project analytics</p>
        </div>
        <span className="px-3 py-1.5 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-semibold border border-emerald-500/20 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />Live
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <KPICard icon={FolderKanban} label="Total Projects" value={projects.length} sub={`${active.length} active`} color="indigo" />
        <KPICard icon={DollarSign} label="Revenue" value={fmtCurrency(analytics.totalRevenue)} color="cyan" />
        <KPICard icon={TrendingUp} label="GP" value={fmtCurrency(analytics.totalGP)} sub={fmtPercent(analytics.overallGPPercent)} color="emerald" />
        <KPICard icon={AlertTriangle} label="Delayed" value={delayed.length} color="red" />
        <KPICard icon={CreditCard} label="Not Billed" value={unbilled.length} color="amber" />
        <KPICard icon={Shield} label="Risky" value={risky.length} sub={fmtPercent(projects.length > 0 ? risky.length / projects.length : 0)} color="violet" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Status Pie */}
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2"><PieIcon size={15} className="text-indigo-400" />Status</h3>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart><Pie data={statusData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={4} dataKey="value">
              {statusData.map((_, i) => <Cell key={i} fill={['#10b981', '#6366f1', '#f59e0b'][i]} />)}
            </Pie><Tooltip contentStyle={TT} /></PieChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap justify-center gap-x-4 mt-2">
            {statusData.map((d, i) => (
              <span key={d.name} className="flex items-center gap-1.5 text-xs text-slate-400">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: ['#10b981', '#6366f1', '#f59e0b'][i] }} />{d.name} ({d.value})
              </span>
            ))}
          </div>
        </div>

        {/* PIC Workload */}
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2"><Users size={15} className="text-cyan-400" />PIC Workload</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={picData} layout="vertical" margin={{ left: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} width={55} />
              <Tooltip contentStyle={TT} />
              <Bar dataKey="active" fill="#6366f1" radius={[0, 4, 4, 0]} name="Active" />
              <Bar dataKey="completed" fill="#10b981" radius={[0, 4, 4, 0]} name="Done" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top GP */}
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2"><TrendingUp size={15} className="text-emerald-400" />Top GP (RM M)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={topGP}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 9 }} angle={-20} textAnchor="end" height={50} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
              <Tooltip contentStyle={TT} formatter={(v: number) => [`RM ${v.toFixed(2)}M`]} />
              <Bar dataKey="gp" fill="#10b981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* AI Insights */}
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2"><Zap size={15} className="text-amber-400" />AI Insights ({insights.length})</h3>
          {!insights.length ? <div className="text-xs text-slate-500 py-4 text-center">All clear.</div> : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {insights.map((ins, i) => {
                const Ic = insightIconMap[ins.icon] || AlertTriangle;
                return (
                  <div key={i} className={`flex items-start gap-3 p-3 rounded-xl border ${insightColorMap[ins.type]}`}>
                    <Ic size={16} className="mt-0.5 flex-shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold">{ins.text}</div>
                      <div className="text-[10px] opacity-70 mt-0.5 truncate">{ins.details}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Revenue by Location */}
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2"><MapPin size={15} className="text-violet-400" />Revenue by Location</h3>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={locArr}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={(v: number) => `${(v / 1e6).toFixed(1)}M`} />
              <Tooltip contentStyle={TT} formatter={(v: number) => [fmtCurrency(v)]} />
              <Bar dataKey="rev" fill="#818cf8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
