import { useAppStore } from '../../stores/app-store';

const PAGE_LABELS: Record<string, string> = {
  dashboard: 'Dashboard', projects: 'Projects', assistant: 'AI Assistant',
  upload: 'Data Import', insights: 'Insights & Risks', export: 'Export Center', settings: 'Settings',
};

export function Topbar() {
  const { page, analytics } = useAppStore();
  return (
    <header className="sticky top-0 z-30 bg-slate-950/80 backdrop-blur-xl border-b border-slate-800/50 px-6 py-3 flex items-center justify-between">
      <div className="text-sm text-slate-400">{PAGE_LABELS[page] || page}</div>
      <div className="flex items-center gap-3">
        <span className="text-xs text-slate-500">{analytics.totalProjects} projects</span>
        <span className="text-xs text-slate-500 hidden sm:inline">
          {new Date().toLocaleDateString('en-MY', { month: 'long', year: 'numeric' })}
        </span>
        <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-xs font-bold text-white">
          PM
        </div>
      </div>
    </header>
  );
}
