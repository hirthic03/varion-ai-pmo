import { useState } from 'react';
import { useAppStore } from '../stores/app-store';
import type { AppSettings } from '../lib/types';
import { Filter, Layers, Info, CheckCircle2 } from 'lucide-react';

export function SettingsPage() {
  const { settings, saveSettings } = useAppStore();
  const [local, setLocal] = useState<AppSettings>({ ...settings });
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const isDirty =
    local.lowProgressThreshold !== settings.lowProgressThreshold ||
    local.overloadThreshold !== settings.overloadThreshold ||
    local.nearingEndDays !== settings.nearingEndDays;

  const handleSave = async () => {
    setSaving(true);
    await saveSettings(local);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-white">Settings</h1>

      <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-6 space-y-6">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <Filter size={15} className="text-indigo-400" />Analysis Thresholds
        </h3>

        {/* Low Progress */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm text-slate-300">Low Progress Threshold</label>
            <span className="text-sm font-bold text-indigo-400 tabular-nums">
              {(local.lowProgressThreshold * 100).toFixed(0)}%
            </span>
          </div>
          <input type="range" min={10} max={80}
            value={local.lowProgressThreshold * 100}
            onChange={e => setLocal(s => ({ ...s, lowProgressThreshold: Number(e.target.value) / 100 }))}
            className="w-full accent-indigo-500 h-2" />
          <div className="flex justify-between text-[10px] text-slate-600 mt-1"><span>10%</span><span>80%</span></div>
        </div>

        {/* Overload */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm text-slate-300">PIC Overload Threshold</label>
            <span className="text-sm font-bold text-indigo-400 tabular-nums">
              {local.overloadThreshold} projects
            </span>
          </div>
          <input type="range" min={2} max={15}
            value={local.overloadThreshold}
            onChange={e => setLocal(s => ({ ...s, overloadThreshold: Number(e.target.value) }))}
            className="w-full accent-indigo-500 h-2" />
          <div className="flex justify-between text-[10px] text-slate-600 mt-1"><span>2</span><span>15</span></div>
        </div>

        {/* Nearing End */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm text-slate-300">Nearing End Alert</label>
            <span className="text-sm font-bold text-indigo-400 tabular-nums">
              {local.nearingEndDays} days
            </span>
          </div>
          <input type="range" min={7} max={90}
            value={local.nearingEndDays}
            onChange={e => setLocal(s => ({ ...s, nearingEndDays: Number(e.target.value) }))}
            className="w-full accent-indigo-500 h-2" />
          <div className="flex justify-between text-[10px] text-slate-600 mt-1"><span>7d</span><span>90d</span></div>
        </div>
      </div>

      {/* AI Provider */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-6">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-3">
          <Layers size={15} className="text-cyan-400" />AI Provider (Future Integration)
        </h3>
        <div className="bg-slate-900/60 rounded-xl p-4 border border-slate-700/30">
          <div className="flex items-start gap-2 text-sm text-slate-400">
            <Info size={14} className="text-slate-500 mt-0.5 flex-shrink-0" />
            <span>
              The AI Assistant uses a deterministic rule-based NLP engine with 26 command patterns.
              All processing runs locally — no external API keys required. Future versions will
              support optional LLM providers for advanced natural language understanding.
            </span>
          </div>
          <div className="mt-3 flex gap-2">
            <span className="px-3 py-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20 text-xs text-emerald-400 font-semibold">
              Rule Engine: Active
            </span>
            <span className="px-3 py-2 bg-slate-800/60 rounded-lg border border-slate-700/30 text-xs text-slate-500">
              LLM: Not configured
            </span>
          </div>
        </div>
      </div>

      {/* Storage Info */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-6">
        <h3 className="text-sm font-semibold text-white mb-3">Storage</h3>
        <div className="text-sm text-slate-400">
          Data is stored locally in SQLite database. All project data, settings, and import
          history persist across app restarts. Use the Data Import page to manage your data.
        </div>
      </div>

      {/* Save */}
      <div className="flex items-center gap-3">
        <button onClick={handleSave} disabled={!isDirty || saving}
          className="px-6 py-3 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl text-white font-semibold transition-colors">
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
        {saved && (
          <span className="text-sm text-emerald-400 font-semibold flex items-center gap-1.5 animate-fade-in">
            <CheckCircle2 size={14} />Settings saved — insights recalculated
          </span>
        )}
      </div>
    </div>
  );
}
