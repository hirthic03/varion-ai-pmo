import type { Project, AppSettings, CommandResult } from './types';
import { fmtCurrency, fmtPercent } from './formatters';
import {
  isDelayed, isNegativeGP, isNotBilled, isNearingEnd,
  isLowProgress, isCostOverrun, isRisky, isOverdue, getPICProjects,
} from './risk-engine';

export function parseCommand(input: string, projects: Project[], settings: AppSettings): CommandResult {
  const q = input.toLowerCase().trim();
  const active = projects.filter(p => p.status !== 'Completed');
  const all = projects;
  const bullet = (r: Project[]) => r.map(p => `• ${p.name} — ${fmtPercent(p.progress)}, PIC: ${p.pic}`).join('\n');

  // 1. Delayed / Overdue
  if (/delay|overdue|behind schedule|late|behind/.test(q)) {
    const r = all.filter(isDelayed);
    return { intent: 'delayed', title: 'Delayed / Overdue', results: r, message: r.length ? `Found ${r.length} delayed:\n${bullet(r)}` : 'No delayed projects.', chartType: r.length ? 'table' : 'none' };
  }
  // 2. Low progress (parametric)
  if (/below\s*(\d+)%?\s*progress|low\s*progress|progress\s*(below|under|less)/.test(q)) {
    const m = q.match(/(\d+)\s*%/); const th = m ? parseInt(m[1]) / 100 : settings.lowProgressThreshold;
    const r = active.filter(p => p.progress < th);
    return { intent: 'lowProgress', title: `Below ${(th * 100).toFixed(0)}%`, results: r, message: `${r.length} project(s) below ${(th * 100).toFixed(0)}%.`, chartType: r.length ? 'bar' : 'none', chartKey: 'progress' };
  }
  // 3. Nearing completion
  if (/near.*complet|almost\s*(done|finish)|above\s*9[05]%|near.*done/.test(q)) {
    const r = active.filter(p => p.progress >= 0.9);
    return { intent: 'nearCompletion', title: 'Nearing Completion (≥90%)', results: r, message: r.length ? `${r.length} at 90%+:\n${bullet(r)}` : 'None above 90%.', chartType: r.length ? 'bar' : 'none', chartKey: 'progress' };
  }
  // 4. No progress
  if (/no\s*progress\s*update|zero\s*progress|0%\s*progress|stall|stuck|no\s*update/.test(q)) {
    const r = active.filter(p => p.progress === 0);
    return { intent: 'noProgress', title: 'No Progress Update', results: r, message: r.length ? `${r.length} at 0%:\n${bullet(r)}` : 'All have progress.', chartType: r.length ? 'table' : 'none' };
  }
  // 5. Highest GP
  if (/highest\s*gp|top\s*gp|most\s*profitable\s*project|best\s*gp|best\s*margin/.test(q)) {
    const r = [...all].filter(p => p.grossProfit > 0).sort((a, b) => b.grossProfit - a.grossProfit).slice(0, 5);
    return { intent: 'highGP', title: 'Top 5 Highest GP', results: r, message: r.length ? `Highest: ${r[0].name} at ${fmtCurrency(r[0].grossProfit)} (${fmtPercent(r[0].gpPercent)} margin).` : 'No GP data.', chartType: r.length ? 'bar' : 'none', chartKey: 'grossProfit' };
  }
  // 6. Lowest GP
  if (/lowest\s*gp|worst\s*gp|least\s*profitable|bottom.*gp/.test(q)) {
    const r = [...all].filter(p => p.revenue > 0).sort((a, b) => a.grossProfit - b.grossProfit).slice(0, 5);
    return { intent: 'lowGP', title: 'Bottom 5 GP', results: r, message: r.length ? `Lowest: ${r[0].name} at ${fmtCurrency(r[0].grossProfit)}.` : 'No data.', chartType: r.length ? 'bar' : 'none', chartKey: 'grossProfit' };
  }
  // 7. Negative GP / Losing money
  if (/negative\s*gp|losing\s*money|loss|financial\s*risk|bleed/.test(q)) {
    const neg = all.filter(p => p.grossProfit < 0);
    if (neg.length > 0) return { intent: 'negativeGP', title: 'Negative GP', results: neg, message: `${neg.length} with negative GP.`, chartType: 'table' };
    const low = [...all].filter(p => p.gpPercent > 0 && p.gpPercent < 0.15 && p.status !== 'Completed').sort((a, b) => a.gpPercent - b.gpPercent);
    return { intent: 'negativeGP', title: 'Low GP (No Negative Found)', results: low.slice(0, 5), message: `No negative GP. ${low.length} below 15% GP%:\n${low.slice(0, 5).map(p => `• ${p.name}: ${fmtPercent(p.gpPercent)}`).join('\n')}`, chartType: low.length ? 'bar' : 'none', chartKey: 'gpPercent' };
  }
  // 8. Not billed
  if (/not\s*billed|no\s*billing|unbilled|no\s*po|not.*invoice|no\s*po\s*value/.test(q)) {
    const r = all.filter(p => isNotBilled(p) && p.status !== 'Completed');
    return { intent: 'notBilled', title: 'Not Billed / No PO', results: r, message: `${r.length} active unbilled project(s).`, chartType: r.length ? 'table' : 'none' };
  }
  // 9. High cost
  if (/high\s*(actual\s*)?cost|expensive|most\s*costly|biggest\s*spend/.test(q)) {
    const r = [...all].filter(p => p.actualCost > 0).sort((a, b) => b.actualCost - a.actualCost).slice(0, 7);
    return { intent: 'highCost', title: 'Highest Cost', results: r, message: r.length ? `Top cost:\n${r.map((p, i) => `${i + 1}. ${p.name}: ${fmtCurrency(p.actualCost)}`).join('\n')}` : 'No cost data.', chartType: r.length ? 'bar' : 'none', chartKey: 'actualCost' };
  }
  // 10. Cost overrun
  if (/cost\s*overrun|over\s*budget|exceeded\s*cost|over\s*spend/.test(q)) {
    const r = all.filter(isCostOverrun);
    return { intent: 'costOverrun', title: 'Cost Overrun', results: r, message: r.length ? `${r.length} over budget.` : 'No overruns.', chartType: r.length ? 'table' : 'none' };
  }
  // 11. Overloaded PIC
  if (/overload|pic.*load|workload|who.*busy|too\s*many|capacity/.test(q)) {
    const picMap = getPICProjects(active);
    const picData = Object.entries(picMap).map(([pic, pjs]) => ({ pic, count: pjs.length, projects: pjs })).sort((a, b) => b.count - a.count);
    const over = picData.filter(p => p.count >= settings.overloadThreshold);
    const results = over.length > 0 ? over[0].projects : picData[0]?.projects || [];
    const msg = over.length > 0
      ? `⚠ Overloaded (≥${settings.overloadThreshold}):\n${over.map(p => `• ${p.pic}: ${p.count} projects`).join('\n')}`
      : `No overload. Workload:\n${picData.map(p => `• ${p.pic}: ${p.count} projects`).join('\n')}`;
    return { intent: 'overloaded', title: 'PIC Workload', results, message: msg, chartType: 'picBar', picData };
  }
  // 12. Client profitability
  if (/client.*profitable|profitable\s*client|best\s*client|most\s*revenue\s*client/.test(q)) {
    const cm: Record<string, { name: string; gp: number; revenue: number; count: number }> = {};
    all.forEach(p => { const c = p.name; if (!cm[c]) cm[c] = { name: c, gp: 0, revenue: 0, count: 0 }; cm[c].gp += p.grossProfit; cm[c].revenue += p.revenue; cm[c].count++; });
    const sorted = Object.values(cm).filter(c => c.gp > 0).sort((a, b) => b.gp - a.gp).slice(0, 8);
    return { intent: 'clientProfit', title: 'Most Profitable', results: [], message: sorted.length ? `Top by GP:\n${sorted.map((c, i) => `${i + 1}. ${c.name}: ${fmtCurrency(c.gp)}`).join('\n')}` : 'No data.', chartType: sorted.length ? 'clientBar' : 'none', clientData: sorted };
  }
  // 13. Subcontractor usage
  if (/subcontractor|sub\s*con|vendor|supplier/.test(q)) {
    const sm: Record<string, number> = {};
    all.forEach(p => { if (p.subcontractors && p.subcontractors !== 'NA') p.subcontractors.split(',').map(s => s.trim()).filter(Boolean).forEach(s => { sm[s] = (sm[s] || 0) + 1; }); });
    const sorted = Object.entries(sm).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name, count]) => ({ name, count }));
    return { intent: 'subcontractor', title: 'Subcontractor Usage', results: [], message: sorted.length ? `Ranking:\n${sorted.map((s, i) => `${i + 1}. ${s.name}: ${s.count}`).join('\n')}` : 'No data.', chartType: sorted.length ? 'subBar' : 'none', subData: sorted };
  }
  // 14. Risky
  if (/risk|risky|danger|critical|warning|flag/.test(q)) {
    const r = all.filter(isRisky);
    return { intent: 'risky', title: 'Risky Projects', results: r, message: r.length ? `${r.length} flagged as risky.` : 'No risks.', chartType: r.length ? 'table' : 'none' };
  }
  // 15. Nearing end
  if (/end.*month|nearing.*end|deadline|expir|closing|due\s*soon/.test(q)) {
    const r = active.filter(p => isNearingEnd(p, 60));
    return { intent: 'nearEnd', title: 'Nearing End Date', results: r, message: r.length ? `${r.length} ending within 60 days.` : 'None near deadline.', chartType: r.length ? 'table' : 'none' };
  }
  // 16. New projects this month
  if (/new\s*project|this\s*month.*project|recent.*project|latest.*project|added\s*this/.test(q)) {
    const now = new Date(); const mo = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const r = all.filter(p => p.startDate && p.startDate.startsWith(mo));
    return { intent: 'newProjects', title: 'New This Month', results: r, message: r.length ? `${r.length} started this month (${mo}).` : `No new projects this month.`, chartType: r.length ? 'table' : 'none' };
  }
  // 17. Manpower heavy
  if (/manpower|headcount|staff.*heavy|resource.*heavy|most\s*staff/.test(q)) {
    const r = [...all].filter(p => { const n = parseInt(p.technicians); return !isNaN(n) && n >= 4; }).sort((a, b) => parseInt(b.technicians) - parseInt(a.technicians));
    return { intent: 'manpower', title: 'Manpower-Heavy', results: r, message: r.length ? `${r.length} with 4+ staff:\n${r.map(p => `• ${p.name}: ${p.technicians}`).join('\n')}` : 'None with 4+ staff.', chartType: r.length ? 'table' : 'none' };
  }
  // 18. Slowest
  if (/slowest|least\s*progress|worst\s*progress|lagging/.test(q)) {
    const r = [...active].sort((a, b) => a.progress - b.progress).slice(0, 5);
    return { intent: 'slowest', title: 'Slowest Progress', results: r, message: r.length ? `Slowest:\n${r.map((p, i) => `${i + 1}. ${p.name}: ${fmtPercent(p.progress)}`).join('\n')}` : 'No active.', chartType: r.length ? 'bar' : 'none', chartKey: 'progress' };
  }
  // 19. Total revenue / GP / financial summary
  if (/total\s*revenue|total\s*po|sum.*revenue|total\s*gp|revenue\s*summary|financial\s*summary/.test(q)) {
    const t = all.reduce((s, p) => s + (p.revenue || 0), 0);
    const g = all.reduce((s, p) => s + (p.grossProfit || 0), 0);
    const c = all.reduce((s, p) => s + (p.actualCost || 0), 0);
    return { intent: 'totalRevenue', title: 'Financial Summary', results: [], message: `📊 Financial Summary (${all.length} Projects)\n\nRevenue: ${fmtCurrency(t)}\nCost: ${fmtCurrency(c)}\nGP: ${fmtCurrency(g)}\nGP%: ${fmtPercent(t > 0 ? g / t : 0)}\n\nCompleted: ${all.filter(p => p.status === 'Completed').length}\nIn Progress: ${all.filter(p => p.status === 'In Progress').length}\nPending: ${all.filter(p => p.status === 'Pending').length}`, chartType: 'summary' };
  }
  // 20. By PIC (named)
  if (/by\s*pic|pic\s*(\w+)|show\s*(santiago|amin|risham|shasi|ck\s*lok)/i.test(q)) {
    const pm = q.match(/(santiago|amin|risham|shasi|ck\s*lok)/i);
    if (pm) {
      const pn = pm[1].charAt(0).toUpperCase() + pm[1].slice(1);
      const r = all.filter(p => p.pic.toLowerCase().replace(/\s+/g, ' ') === pm[1].toLowerCase().replace(/\s+/g, ' '));
      const gp = r.reduce((s, p) => s + p.grossProfit, 0);
      return { intent: 'byPIC', title: `Projects: ${pn}`, results: r, message: r.length ? `${r.length} under ${pn}.\nTotal GP: ${fmtCurrency(gp)}` : `No projects for "${pn}".`, chartType: r.length ? 'table' : 'none' };
    }
  }
  // 21. Best PIC performance
  if (/best\s*pic|top\s*pic|pic.*performance|who.*best|pic.*rank/.test(q)) {
    const pm: Record<string, { gp: number; rev: number; count: number; completed: number }> = {};
    all.forEach(p => { if (!pm[p.pic]) pm[p.pic] = { gp: 0, rev: 0, count: 0, completed: 0 }; pm[p.pic].gp += p.grossProfit; pm[p.pic].rev += p.revenue; pm[p.pic].count++; if (p.status === 'Completed') pm[p.pic].completed++; });
    const sorted = Object.entries(pm).map(([name, d]) => ({ name, ...d })).sort((a, b) => b.gp - a.gp);
    return { intent: 'bestPIC', title: 'PIC Performance', results: [], message: `PIC Ranking (by GP):\n\n${sorted.map((p, i) => `${i + 1}. ${p.name}\n   GP: ${fmtCurrency(p.gp)} | ${p.count} projects, ${p.completed} completed`).join('\n\n')}`, chartType: 'summary' };
  }
  // 22-24. Status filters
  if (/completed|done|finished/.test(q)) { const r = all.filter(p => p.status === 'Completed'); return { intent: 'completed', title: 'Completed', results: r, message: `${r.length} completed.`, chartType: r.length ? 'table' : 'none' }; }
  if (/pending|not\s*started|waiting/.test(q)) { const r = all.filter(p => p.status === 'Pending'); return { intent: 'pending', title: 'Pending', results: r, message: `${r.length} pending.`, chartType: r.length ? 'table' : 'none' }; }
  if (/in\s*progress|active|ongoing/.test(q)) { const r = all.filter(p => p.status === 'In Progress'); return { intent: 'inProgress', title: 'In Progress', results: r, message: `${r.length} in progress.`, chartType: r.length ? 'table' : 'none' }; }
  // 25. Show all
  if (/^(all|every|show\s*projects|list|overview|summary)/.test(q)) return { intent: 'all', title: 'All Projects', results: all, message: `All ${all.length} projects.`, chartType: 'table' };
  // 26. Help
  if (/help|what\s*can|command|how\s*to/.test(q)) return { intent: 'help', title: 'Available Commands', results: [], message: `📊 Progress: show delayed, below X%, nearing completion, no progress\n💰 Commercial: highest/lowest GP, losing money, not billed, high cost, cost overrun\n👥 PMO: overloaded PIC, manpower, ending this month, new projects, show [PIC name]\n🔍 Insights: risky, profitable client, subcontractor, PIC ranking\n📋 Filters: completed, pending, in progress, all\n📤 Try: "total revenue", "financial summary"`, chartType: 'none' };

  return { intent: 'unknown', title: 'AI Response', results: [], message: `Couldn't parse "${input}". Try "Help" to see all commands.`, chartType: 'none' };
}
