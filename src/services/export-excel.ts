import * as XLSX from 'xlsx';
import type { Project } from '../lib/types';

export function downloadExcel(projects: Project[], fileName?: string): void {
  const wb = XLSX.utils.book_new();

  const rows = projects.map((p, i) => ({
    '#': i + 1,
    'SO Number': p.soNumber || '',
    'Project Name': p.name || '',
    'PIC': p.pic || '',
    'Status': p.status || '',
    'Progress (%)': ((p.progress || 0) * 100).toFixed(1),
    'Location': p.location || '',
    'Scope': p.scope || '',
    'Technicians': p.technicians || '',
    'Subcontractors': p.subcontractors || '',
    'Start Date': p.startDate || '',
    'End Date': p.endDate || 'TBC',
    'PO Number': p.poNumber || '',
    'PO Value (RM)': p.poValue || 0,
    'Actual Cost (RM)': p.actualCost || 0,
    'Revenue (RM)': p.revenue || 0,
    'Gross Profit (RM)': p.grossProfit || 0,
    'GP %': ((p.gpPercent || 0) * 100).toFixed(1),
    'Remarks': p.remark || '',
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 4 }, { wch: 14 }, { wch: 28 }, { wch: 12 }, { wch: 14 },
    { wch: 12 }, { wch: 16 }, { wch: 24 }, { wch: 12 }, { wch: 30 },
    { wch: 12 }, { wch: 12 }, { wch: 18 }, { wch: 16 }, { wch: 16 },
    { wch: 16 }, { wch: 16 }, { wch: 8 }, { wch: 30 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Projects');

  // Summary sheet
  const totalRev = projects.reduce((s, p) => s + (p.revenue || 0), 0);
  const totalGP = projects.reduce((s, p) => s + (p.grossProfit || 0), 0);
  const totalCost = projects.reduce((s, p) => s + (p.actualCost || 0), 0);
  const summaryRows = [
    { Metric: 'Total Projects', Value: projects.length },
    { Metric: 'Completed', Value: projects.filter(p => p.status === 'Completed').length },
    { Metric: 'In Progress', Value: projects.filter(p => p.status === 'In Progress').length },
    { Metric: 'Pending', Value: projects.filter(p => p.status === 'Pending').length },
    { Metric: 'Total Revenue (RM)', Value: totalRev },
    { Metric: 'Total Actual Cost (RM)', Value: totalCost },
    { Metric: 'Total Gross Profit (RM)', Value: totalGP },
    { Metric: 'Overall GP %', Value: totalRev > 0 ? ((totalGP / totalRev) * 100).toFixed(1) + '%' : '0%' },
    { Metric: 'Export Date', Value: new Date().toLocaleString() },
  ];
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 28 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

  XLSX.writeFile(wb, fileName || `Varion_PMO_Export_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
