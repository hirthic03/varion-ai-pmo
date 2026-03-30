import * as XLSX from 'xlsx';
import type { Project } from '../lib/types';

function parseNumeric(val: unknown): number {
  if (val == null) return 0;
  if (typeof val === 'number') return val;
  const s = String(val).replace(/[RM,\s]/g, '').trim();
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}

function parseProgress(val: unknown): number {
  if (val == null) return 0;
  if (typeof val === 'number') return val > 1 ? val / 100 : val;
  const s = String(val).replace('%', '').trim();
  const n = parseFloat(s);
  if (isNaN(n)) return 0;
  return n > 1 ? n / 100 : n;
}

function parseDate(val: unknown): string | null {
  if (val == null) return null;
  if (val instanceof Date) {
    if (isNaN(val.getTime())) return null;
    return val.toISOString().split('T')[0];
  }
  const s = String(val).trim();
  if (!s || /^(TBC|TBA|NA|0|-|pending|depend)/i.test(s)) return null;
  try {
    const d = new Date(s);
    if (!isNaN(d.getTime())) return d.toISOString().split('T')[0];
  } catch { /* ignore */ }
  return null;
}

function parseStatus(val: unknown): 'In Progress' | 'Completed' | 'Pending' {
  const s = String(val || '').toLowerCase().trim();
  if (s.includes('completed') || s.includes('done')) return 'Completed';
  if (s.includes('in progress') || s.includes('ongoing') || s.includes('active')) return 'In Progress';
  return 'Pending';
}

export interface ParseResult {
  success: boolean;
  rowsImported: number;
  rowsSkipped: number;
  warnings: string[];
  batchId: string;
  projects: Omit<Project, 'id' | 'createdAt'>[];
}

export function parseExcelBuffer(buffer: ArrayBuffer, fileName: string): ParseResult {
  const batchId = `import_${Date.now()}`;
  const warnings: string[] = [];
  const projects: Omit<Project, 'id' | 'createdAt'>[] = [];

  try {
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });

    const sheetPriority = ['PMO Summary', 'Dashboard Data'];
    let sheetName = sheetPriority.find(s => workbook.SheetNames.includes(s));
    if (!sheetName) sheetName = workbook.SheetNames[0];
    warnings.push(`Using sheet: ${sheetName}`);

    const sheet = workbook.Sheets[sheetName];
    const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1');

    // Auto-detect header row
    let headerRowIndex = -1;
    for (let r = range.s.r; r <= Math.min(range.s.r + 5, range.e.r); r++) {
      for (let c = range.s.c; c <= range.e.c; c++) {
        const cell = sheet[XLSX.utils.encode_cell({ r, c })];
        if (cell && cell.v) {
          const val = String(cell.v).toLowerCase().trim();
          if (val === 'so number' || val === 'project/client name' || val === 'project') {
            headerRowIndex = r;
            break;
          }
        }
      }
      if (headerRowIndex >= 0) break;
    }

    if (headerRowIndex < 0) {
      headerRowIndex = 0;
      warnings.push('Could not auto-detect header row, using row 1');
    }

    // Read headers
    const headers: Record<number, string> = {};
    for (let c = range.s.c; c <= range.e.c; c++) {
      const cell = sheet[XLSX.utils.encode_cell({ r: headerRowIndex, c })];
      if (cell && cell.v) headers[c] = String(cell.v).trim();
    }

    let skipped = 0;
    const reportingMonth = new Date().toISOString().slice(0, 7);

    for (let r = headerRowIndex + 1; r <= range.e.r; r++) {
      const row: Record<string, unknown> = {};
      for (let c = range.s.c; c <= range.e.c; c++) {
        const header = headers[c];
        if (!header) continue;
        const cell = sheet[XLSX.utils.encode_cell({ r, c })];
        row[header] = cell ? cell.v : null;
      }

      const name = String(row['Project/Client Name'] || row['Project'] || '').trim();
      if (!name || name === 'PMO Summary' || name === 'Project/Client Name' || name === 'Project') {
        skipped++;
        continue;
      }

      const soNumber = String(row['SO Number'] || '').trim();
      const progress = parseProgress(row['Progress Num'] ?? row['Progress']);
      const actualCost = parseNumeric(row['Actual Cost Num'] ?? row['Actual Cost']);
      const grossProfit = parseNumeric(row['Gross Profit Num'] ?? row['Gross Profit (GP)'] ?? row['Gross Profit']);
      const gpPercent = parseProgress(row['GP % Num'] ?? row['Gross Profit %']);
      const revenue = parseNumeric(row['Revenue Num']);
      const poValue = revenue > 0 ? revenue : parseNumeric(row['PO Value']);

      projects.push({
        soNumber,
        name,
        startDate: parseDate(row['Project Start Date']),
        endDate: parseDate(row['Project End Date']),
        location: String(row['Location'] || '').trim(),
        scope: String(row['Scope'] || '').trim(),
        pic: String(row['Project PIC'] || row['PIC'] || '').trim(),
        technicians: String(row['Technicians (RISB Staff)'] || row['Technicians'] || '').trim(),
        subcontractors: String(row['Subcontractors'] || '').trim(),
        progress,
        status: parseStatus(row['Status']),
        remark: String(row['Remark'] || '').trim(),
        poNumber: String(row['PO Number'] || '').trim(),
        poValue,
        actualCost,
        grossProfit,
        gpPercent,
        revenue: revenue > 0 ? revenue : poValue,
        importBatch: batchId,
        reportingMonth,
      });
    }

    if (projects.length === 0) {
      warnings.push('No valid records parsed. Check column headers.');
    }

    return { success: projects.length > 0, rowsImported: projects.length, rowsSkipped: skipped, warnings, batchId, projects };
  } catch (err: any) {
    return { success: false, rowsImported: 0, rowsSkipped: 0, warnings: [`Parse error: ${err.message}`], batchId, projects: [] };
  }
}
