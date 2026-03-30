import { z } from 'zod';

export const ProjectSchema = z.object({
  id: z.number().optional(),
  soNumber: z.string(),
  name: z.string().min(1),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  location: z.string().default(''),
  scope: z.string().default(''),
  pic: z.string().default(''),
  technicians: z.string().default(''),
  subcontractors: z.string().default(''),
  progress: z.number().min(0).max(1).default(0),
  status: z.enum(['In Progress', 'Completed', 'Pending']).default('Pending'),
  remark: z.string().default(''),
  poNumber: z.string().default(''),
  poValue: z.number().default(0),
  actualCost: z.number().default(0),
  grossProfit: z.number().default(0),
  gpPercent: z.number().default(0),
  revenue: z.number().default(0),
  importBatch: z.string().nullable().optional(),
  reportingMonth: z.string().nullable().optional(),
});

export type Project = z.infer<typeof ProjectSchema> & {
  id: number;
  createdAt?: string;
};

export interface Insight {
  type: 'danger' | 'warning' | 'info';
  icon: string;
  text: string;
  details: string;
}

export interface PICWorkloadEntry { pic: string; count: number; projects: Project[]; }
export interface ClientProfitEntry { name: string; gp: number; revenue: number; count: number; }
export interface SubcontractorEntry { name: string; count: number; }

export interface CommandResult {
  intent: string;
  title: string;
  results: Project[];
  message: string;
  chartType: 'table' | 'bar' | 'picBar' | 'clientBar' | 'subBar' | 'summary' | 'none';
  chartKey?: 'progress' | 'grossProfit' | 'gpPercent' | 'actualCost' | 'revenue';
  picData?: PICWorkloadEntry[];
  clientData?: ClientProfitEntry[];
  subData?: SubcontractorEntry[];
}

export interface AppSettings {
  lowProgressThreshold: number;
  overloadThreshold: number;
  highCostRiskPercent: number;
  nearingEndDays: number;
  negativeGPThreshold: number;
  currency: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  lowProgressThreshold: 0.50,
  overloadThreshold: 5,
  highCostRiskPercent: 0.80,
  nearingEndDays: 30,
  negativeGPThreshold: 0,
  currency: 'RM',
};

export function getProjectNumericField(
  p: Project,
  key: 'progress' | 'grossProfit' | 'gpPercent' | 'actualCost' | 'revenue'
): number {
  switch (key) {
    case 'progress': return p.progress;
    case 'grossProfit': return p.grossProfit;
    case 'gpPercent': return p.gpPercent;
    case 'actualCost': return p.actualCost;
    case 'revenue': return p.revenue;
    default: return 0;
  }
}

export interface AnalyticsSummary {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  pendingProjects: number;
  delayedCount: number;
  riskyCount: number;
  unbilledCount: number;
  totalRevenue: number;
  totalGP: number;
  totalCost: number;
  avgProgress: number;
  overallGPPercent: number;
}

export interface ImportLog {
  id: number;
  fileName: string;
  rowsImported: number;
  rowsSkipped: number;
  batchId: string;
  createdAt: string;
}
