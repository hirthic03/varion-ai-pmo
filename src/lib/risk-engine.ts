import type { Project } from './types';

export function isOverdue(p: Project): boolean {
  if (!p.endDate || p.status === 'Completed') return false;
  return new Date(p.endDate) < new Date();
}

export function isDelayed(p: Project): boolean {
  if (p.status === 'Completed') return false;
  if (isOverdue(p)) return true;
  if (p.progress < 0.5 && p.status === 'In Progress') return true;
  return false;
}

export function isNegativeGP(p: Project): boolean {
  return p.grossProfit < 0;
}

export function isNotBilled(p: Project): boolean {
  return !p.poNumber || p.poNumber.trim() === '' || p.poValue <= 0;
}

export function isNearingEnd(p: Project, days = 30): boolean {
  if (!p.endDate || p.status === 'Completed') return false;
  const diff = (new Date(p.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
  return diff > 0 && diff <= days;
}

export function isLowProgress(p: Project, threshold = 0.5): boolean {
  return p.status === 'In Progress' && p.progress < threshold;
}

export function isCostOverrun(p: Project): boolean {
  return p.actualCost > p.revenue && p.revenue > 0;
}

export function isRisky(p: Project): boolean {
  return isOverdue(p) || isNegativeGP(p) || isCostOverrun(p) || isLowProgress(p, 0.3);
}

export function getRiskFlags(p: Project): string[] {
  const flags: string[] = [];
  if (isOverdue(p)) flags.push('Overdue');
  if (isNegativeGP(p)) flags.push('Neg GP');
  if (isCostOverrun(p)) flags.push('Cost Overrun');
  if (isLowProgress(p, 0.3)) flags.push('Low Progress');
  return flags;
}

export function getPICProjects(projects: Project[]): Record<string, Project[]> {
  const map: Record<string, Project[]> = {};
  projects.forEach(p => {
    if (!map[p.pic]) map[p.pic] = [];
    map[p.pic].push(p);
  });
  return map;
}
