import type { Project, AnalyticsSummary } from './types';
import { isDelayed, isRisky, isNotBilled } from './risk-engine';

export function computeAnalytics(projects: Project[]): AnalyticsSummary {
  const active = projects.filter(p => p.status !== 'Completed');
  const completed = projects.filter(p => p.status === 'Completed');
  const pending = projects.filter(p => p.status === 'Pending');
  const inProgress = projects.filter(p => p.status === 'In Progress');
  const delayed = projects.filter(isDelayed);
  const risky = projects.filter(isRisky);
  const unbilled = active.filter(isNotBilled);

  const totalRevenue = projects.reduce((s, p) => s + (p.revenue || 0), 0);
  const totalGP = projects.reduce((s, p) => s + (p.grossProfit || 0), 0);
  const totalCost = projects.reduce((s, p) => s + (p.actualCost || 0), 0);
  const avgProgress = inProgress.length > 0
    ? inProgress.reduce((s, p) => s + p.progress, 0) / inProgress.length
    : 0;

  return {
    totalProjects: projects.length,
    activeProjects: active.length,
    completedProjects: completed.length,
    pendingProjects: pending.length,
    delayedCount: delayed.length,
    riskyCount: risky.length,
    unbilledCount: unbilled.length,
    totalRevenue,
    totalGP,
    totalCost,
    avgProgress,
    overallGPPercent: totalRevenue > 0 ? totalGP / totalRevenue : 0,
  };
}
