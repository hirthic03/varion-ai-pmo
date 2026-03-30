import { useAppStore } from '../../stores/app-store';
import {
  LayoutDashboard, FolderKanban, MessageSquare, Upload,
  Lightbulb, Settings, ChevronRight, Zap, FileDown,
} from 'lucide-react';

const NAV = [
  { id: 'dashboard' as const, label: 'Dashboard', icon: LayoutDashboard },
  { id: 'projects' as const, label: 'Projects', icon: FolderKanban },
  { id: 'assistant' as const, label: 'AI Assistant', icon: MessageSquare },
  { id: 'upload' as const, label: 'Data Import', icon: Upload },
  { id: 'insights' as const, label: 'Insights', icon: Lightbulb },
  { id: 'export' as const, label: 'Export', icon: FileDown },
  { id: 'settings' as const, label: 'Settings', icon: Settings },
];

export function Sidebar() {
  const { page, setPage, sidebarCollapsed, toggleSidebar, insights } = useAppStore();

  return (
    <aside className={`${sidebarCollapsed ? 'w-16' : 'w-60'} bg-slate-900/80 border-r border-slate-800/80 flex flex-col transition-all duration-300 flex-shrink-0 h-full`}>
      {/* Logo */}
      <div className={`p-4 border-b border-slate-800/60 flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-3'}`}>
        <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-cyan-500 rounded-xl flex items-center justify-center flex-shrink-0">
          <Zap size={18} className="text-white" />
        </div>
        {!sidebarCollapsed && (
          <div>
            <div className="text-sm font-bold text-white tracking-tight">VARION AI</div>
            <div className="text-[10px] text-slate-500">PMO Intelligence</div>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 p-2 space-y-1">
        {NAV.map(item => (
          <button
            key={item.id}
            onClick={() => setPage(item.id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all
              ${page === item.id ? 'bg-indigo-500/15 text-indigo-400 font-semibold' : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'}
              ${sidebarCollapsed ? 'justify-center' : ''}`}
          >
            <item.icon size={18} />
            {!sidebarCollapsed && <span>{item.label}</span>}
            {!sidebarCollapsed && item.id === 'insights' && insights.length > 0 && (
              <span className="ml-auto px-1.5 py-0.5 bg-red-500/20 text-red-400 text-[10px] font-bold rounded-full min-w-[20px] text-center">
                {insights.length}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Collapse toggle */}
      <div className="p-2 border-t border-slate-800/60">
        <button
          onClick={toggleSidebar}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-slate-500 hover:bg-slate-800/60 text-xs"
        >
          <ChevronRight size={14} className={`transition-transform ${sidebarCollapsed ? '' : 'rotate-180'}`} />
          {!sidebarCollapsed && 'Collapse'}
        </button>
      </div>
    </aside>
  );
}
