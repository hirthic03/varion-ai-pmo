import { useState, useRef, useEffect } from 'react';
import { useAppStore } from '../stores/app-store';
import { parseCommand } from '../lib/nlp-parser';
import { getProjectNumericField } from '../lib/types';
import type { CommandResult } from '../lib/types';
import { fmtCurrency, fmtPercent } from '../lib/formatters';
import { StatusBadge } from '../components/ui';
import { Bot, User, Send, Sparkles } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';

const TT = { background: '#1e293b', border: '1px solid #334155', borderRadius: 12, color: '#f8fafc', fontSize: 12 };

interface ChatMsg { role: 'ai' | 'user'; text: string; data: CommandResult | null; }

const QUICK = [
  'Show delayed projects', 'Highest GP', 'Risky projects', 'Overloaded PIC',
  'Below 50% progress', 'Losing money', 'Most profitable client',
  'Subcontractor usage', 'Financial summary', 'Help',
];

function ResultChart({ data }: { data: CommandResult }) {
  if (data.chartType === 'bar' && data.results.length > 0 && data.chartKey) {
    const isPct = data.chartKey === 'progress' || data.chartKey === 'gpPercent';
    const cd = data.results.map(p => ({
      name: p.name.length > 18 ? p.name.slice(0, 18) + '…' : p.name,
      value: isPct ? getProjectNumericField(p, data.chartKey!) * 100 : getProjectNumericField(p, data.chartKey!) / 1e3,
    }));
    return (
      <div className="bg-slate-800/60 rounded-xl p-3 mt-2 border border-slate-700/30">
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={cd}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 9 }} angle={-15} textAnchor="end" height={50} />
            <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
            <Tooltip contentStyle={TT} />
            <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }
  if (data.chartType === 'picBar' && data.picData) {
    return (
      <div className="bg-slate-800/60 rounded-xl p-3 mt-2 border border-slate-700/30">
        <ResponsiveContainer width="100%" height={140}>
          <BarChart data={data.picData} layout="vertical" margin={{ left: 60 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis type="number" tick={{ fill: '#64748b', fontSize: 10 }} />
            <YAxis type="category" dataKey="pic" tick={{ fill: '#94a3b8', fontSize: 11 }} width={55} />
            <Tooltip contentStyle={TT} />
            <Bar dataKey="count" fill="#06b6d4" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }
  if (data.chartType === 'clientBar' && data.clientData) {
    const cd = data.clientData.map(c => ({ name: c.name.length > 16 ? c.name.slice(0, 16) + '…' : c.name, gp: c.gp / 1e3 }));
    return (
      <div className="bg-slate-800/60 rounded-xl p-3 mt-2 border border-slate-700/30">
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={cd}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 9 }} angle={-15} textAnchor="end" height={45} />
            <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
            <Tooltip contentStyle={TT} formatter={(v: number) => [`RM ${v.toFixed(1)}K`]} />
            <Bar dataKey="gp" fill="#10b981" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }
  if (data.chartType === 'subBar' && data.subData) {
    return (
      <div className="bg-slate-800/60 rounded-xl p-3 mt-2 border border-slate-700/30">
        <ResponsiveContainer width="100%" height={Math.min(data.subData.length * 28 + 40, 220)}>
          <BarChart data={data.subData} layout="vertical" margin={{ left: 110 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis type="number" tick={{ fill: '#64748b', fontSize: 10 }} />
            <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 9 }} width={105} />
            <Tooltip contentStyle={TT} />
            <Bar dataKey="count" fill="#f59e0b" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }
  if (data.chartType === 'table' && data.results.length > 0) {
    return (
      <div className="bg-slate-800/60 rounded-xl mt-2 border border-slate-700/30 overflow-x-auto">
        <table className="w-full text-xs min-w-[420px]">
          <thead>
            <tr className="border-b border-slate-700/40">
              {['Project', 'PIC', 'Status', 'Progress', 'GP', 'GP%'].map(h => (
                <th key={h} className="text-left px-3 py-2 text-slate-500 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.results.slice(0, 10).map(p => (
              <tr key={p.id} className="border-b border-slate-800/30 hover:bg-slate-800/40">
                <td className="px-3 py-2 text-white font-medium max-w-[140px] truncate">{p.name}</td>
                <td className="px-3 py-2 text-slate-400">{p.pic}</td>
                <td className="px-3 py-2"><StatusBadge status={p.status} /></td>
                <td className="px-3 py-2 text-slate-300 tabular-nums">{fmtPercent(p.progress)}</td>
                <td className={`px-3 py-2 font-semibold tabular-nums ${p.grossProfit < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                  {fmtCurrency(p.grossProfit)}
                </td>
                <td className="px-3 py-2 text-slate-300 tabular-nums">{fmtPercent(p.gpPercent)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.results.length > 10 && <div className="px-3 py-2 text-[10px] text-slate-500">10 of {data.results.length}</div>}
      </div>
    );
  }
  return null;
}

export function AssistantPage() {
  const { projects, settings } = useAppStore();
  const [msgs, setMsgs] = useState<ChatMsg[]>([{
    role: 'ai',
    text: `Welcome to Varion AI. Analyzing ${projects.length} projects.\nTry "Show delayed projects" or "Help"`,
    data: null,
  }]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const send = (t?: string) => {
    const m = (t || input).trim();
    if (!m) return;
    setMsgs(prev => [...prev, { role: 'user', text: m, data: null }]);
    setInput('');
    setTyping(true);
    setTimeout(() => {
      const r = parseCommand(m, projects, settings);
      setMsgs(prev => [...prev, { role: 'ai', text: r.message, data: r }]);
      setTyping(false);
    }, 400 + Math.random() * 400);
  };

  useEffect(() => {
    ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: 'smooth' });
  }, [msgs, typing]);

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)]">
      <div className="mb-3">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Sparkles size={22} className="text-indigo-400" />AI Assistant
        </h1>
        <p className="text-sm text-slate-400 mt-1">Ask about {projects.length} projects</p>
      </div>

      <div ref={ref} className="flex-1 overflow-y-auto space-y-3 pr-2 pb-4">
        {msgs.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] ${
              msg.role === 'user'
                ? 'bg-indigo-500/20 border border-indigo-500/30 rounded-2xl rounded-br-md'
                : 'bg-slate-800/60 border border-slate-700/40 rounded-2xl rounded-bl-md'
            } px-4 py-3`}>
              <div className="flex items-center gap-2 mb-1.5">
                {msg.role === 'ai' ? <Bot size={14} className="text-indigo-400" /> : <User size={14} className="text-slate-400" />}
                <span className="text-[10px] font-semibold text-slate-500 uppercase">
                  {msg.role === 'ai' ? 'Varion AI' : 'You'}
                </span>
              </div>
              <div className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">{msg.text}</div>
              {msg.data && msg.data.chartType !== 'none' && msg.data.chartType !== 'summary' && (
                <ResultChart data={msg.data} />
              )}
            </div>
          </div>
        ))}
        {typing && (
          <div className="flex justify-start">
            <div className="bg-slate-800/60 border border-slate-700/40 rounded-2xl rounded-bl-md px-4 py-3">
              <div className="flex items-center gap-2">
                <Bot size={14} className="text-indigo-400" />
                <span className="text-[10px] font-semibold text-slate-500">VARION AI</span>
              </div>
              <div className="flex gap-1 mt-2">
                {[0, 1, 2].map(i => (
                  <div key={i} className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 pt-2 no-scrollbar">
        {QUICK.map(c => (
          <button key={c} onClick={() => send(c)}
            className="px-3 py-1.5 bg-slate-800/60 border border-slate-700/40 rounded-full text-xs text-slate-400 whitespace-nowrap hover:bg-indigo-500/10 hover:text-indigo-400 hover:border-indigo-500/30 transition-all flex-shrink-0">
            {c}
          </button>
        ))}
      </div>

      <div className="flex gap-2 pt-2">
        <input value={input} onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
          placeholder="Ask anything about your projects..."
          className="flex-1 bg-slate-800/60 border border-slate-700/50 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50" />
        <button onClick={() => send()} disabled={!input.trim()}
          className="px-4 py-3 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-40 rounded-xl text-white transition-colors">
          <Send size={16} />
        </button>
      </div>
    </div>
  );
}
