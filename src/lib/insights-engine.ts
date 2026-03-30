import type { Project, AppSettings, Insight } from './types';
import { isDelayed, isNotBilled, isNearingEnd, getPICProjects } from './risk-engine';

export function generateInsights(projects: Project[], settings: AppSettings): Insight[] {
  const active = projects.filter(p => p.status !== 'Completed');
  const insights: Insight[] = [];

  const delayed = projects.filter(isDelayed);
  if (delayed.length > 0) {
    insights.push({
      type: 'danger', icon: 'AlertTriangle',
      text: `${delayed.length} project(s) delayed or overdue`,
      details: delayed.map(p => p.name).join(', '),
    });
  }

  const lowGP = projects.filter(p => p.gpPercent > 0 && p.gpPercent < 0.15 && p.status !== 'Completed');
  if (lowGP.length > 0) {
    insights.push({
      type: 'warning', icon: 'AlertCircle',
      text: `${lowGP.length} project(s) with GP% below 15%`,
      details: lowGP.map(p => `${p.name} (${(p.gpPercent * 100).toFixed(1)}%)`).join(', '),
    });
  }

  const unbilled = active.filter(isNotBilled);
  if (unbilled.length > 0) {
    insights.push({
      type: 'warning', icon: 'CreditCard',
      text: `${unbilled.length} active project(s) not billed`,
      details: unbilled.map(p => p.name).join(', '),
    });
  }

  const nearEnd = active.filter(p => isNearingEnd(p, settings.nearingEndDays));
  if (nearEnd.length > 0) {
    insights.push({
      type: 'info', icon: 'Clock',
      text: `${nearEnd.length} project(s) ending within ${settings.nearingEndDays} days`,
      details: nearEnd.map(p => p.name).join(', '),
    });
  }

  const picMap = getPICProjects(active);
  Object.entries(picMap).forEach(([pic, pjs]) => {
    if (pjs.length >= settings.overloadThreshold) {
      insights.push({
        type: 'warning', icon: 'Users',
        text: `${pic} managing ${pjs.length} active projects (overloaded)`,
        details: pjs.map(p => p.name).join(', '),
      });
    }
  });

  const noProgress = active.filter(p => p.progress === 0);
  if (noProgress.length > 0) {
    insights.push({
      type: 'warning', icon: 'Activity',
      text: `${noProgress.length} project(s) with 0% progress`,
      details: noProgress.map(p => p.name).join(', '),
    });
  }

  const lowProg = active.filter(p => p.progress > 0 && p.progress < 0.2);
  if (lowProg.length > 0) {
    insights.push({
      type: 'info', icon: 'Target',
      text: `${lowProg.length} project(s) below 20% progress`,
      details: lowProg.map(p => `${p.name} (${(p.progress * 100).toFixed(1)}%)`).join(', '),
    });
  }

  return insights;
}
