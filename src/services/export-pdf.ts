import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { Project } from '../lib/types';
import { isDelayed, isRisky, isNotBilled, isCostOverrun, getRiskFlags, getPICProjects } from '../lib/risk-engine';

// ═══════════════════════════════════════
// COLOR PALETTE
// ═══════════════════════════════════════
const C = {
  brand: [99, 102, 241] as [number, number, number],     // indigo-500
  brandDark: [55, 48, 163] as [number, number, number],   // indigo-700
  cyan: [6, 182, 212] as [number, number, number],
  emerald: [16, 185, 129] as [number, number, number],
  amber: [245, 158, 11] as [number, number, number],
  red: [239, 68, 68] as [number, number, number],
  violet: [139, 92, 246] as [number, number, number],
  slate950: [15, 23, 42] as [number, number, number],
  slate800: [30, 41, 59] as [number, number, number],
  slate700: [51, 65, 85] as [number, number, number],
  slate500: [100, 116, 139] as [number, number, number],
  slate300: [148, 163, 184] as [number, number, number],
  slate100: [241, 245, 249] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
  black: [0, 0, 0] as [number, number, number],
};

const fmtRM = (n: number) => {
  if (Math.abs(n) >= 1e6) return `RM ${(n / 1e6).toFixed(2)}M`;
  if (Math.abs(n) >= 1e3) return `RM ${(n / 1e3).toFixed(1)}K`;
  return `RM ${n.toFixed(0)}`;
};
const fmtPct = (n: number) => `${(n * 100).toFixed(1)}%`;

// ═══════════════════════════════════════
// DRAWING HELPERS
// ═══════════════════════════════════════
function drawRoundedRect(doc: jsPDF, x: number, y: number, w: number, h: number, r: number, color: [number, number, number]) {
  doc.setFillColor(...color);
  doc.roundedRect(x, y, w, h, r, r, 'F');
}

function drawKPICard(doc: jsPDF, x: number, y: number, w: number, h: number, label: string, value: string, accent: [number, number, number]) {
  // Card background
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(x, y, w, h, 3, 3, 'F');
  // Accent bar on top
  doc.setFillColor(...accent);
  doc.roundedRect(x, y, w, 3, 3, 3, 'F');
  doc.rect(x, y + 1.5, w, 1.5, 'F');
  // Value
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...C.slate800);
  doc.text(value, x + w / 2, y + 16, { align: 'center' });
  // Label
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...C.slate500);
  doc.text(label, x + w / 2, y + 23, { align: 'center' });
}

function drawPieChart(doc: jsPDF, cx: number, cy: number, radius: number, slices: { value: number; color: [number, number, number]; label: string }[]) {
  const total = slices.reduce((s, sl) => s + sl.value, 0);
  if (total === 0) return;

  let startAngle = -Math.PI / 2;
  slices.forEach(slice => {
    if (slice.value <= 0) return;
    const sweepAngle = (slice.value / total) * Math.PI * 2;
    const endAngle = startAngle + sweepAngle;

    // Draw filled arc using small line segments
    doc.setFillColor(...slice.color);
    const points: [number, number][] = [[cx, cy]];
    const steps = Math.max(20, Math.ceil(sweepAngle * 20));
    for (let i = 0; i <= steps; i++) {
      const angle = startAngle + (sweepAngle * i) / steps;
      points.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]);
    }
    // Draw as polygon
    doc.setDrawColor(...slice.color);
    doc.setLineWidth(0.1);
    const xArr = points.map(p => p[0]);
    const yArr = points.map(p => p[1]);
    // Use triangle fan approach
    for (let i = 1; i < points.length - 1; i++) {
      doc.triangle(
        cx, cy,
        points[i][0], points[i][1],
        points[i + 1][0], points[i + 1][1],
        'F'
      );
    }

    startAngle = endAngle;
  });

  // White center for donut
  doc.setFillColor(...C.white);
  const inner = radius * 0.55;
  doc.circle(cx, cy, inner, 'F');
}

function drawHorizontalBarChart(
  doc: jsPDF, x: number, y: number, w: number, h: number,
  data: { label: string; value: number; color: [number, number, number] }[]
) {
  const maxVal = Math.max(...data.map(d => d.value), 1);
  const barH = Math.min(8, (h - 4) / data.length - 2);
  const labelW = 35;
  const barAreaW = w - labelW - 20;

  data.forEach((d, i) => {
    const by = y + i * (barH + 3);
    // Label
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...C.slate700);
    const truncLabel = d.label.length > 18 ? d.label.slice(0, 18) + '…' : d.label;
    doc.text(truncLabel, x + labelW - 2, by + barH / 2 + 1.5, { align: 'right' });
    // Bar background
    doc.setFillColor(226, 232, 240);
    doc.roundedRect(x + labelW, by, barAreaW, barH, 2, 2, 'F');
    // Bar fill
    const barW = Math.max(2, (d.value / maxVal) * barAreaW);
    doc.setFillColor(...d.color);
    doc.roundedRect(x + labelW, by, barW, barH, 2, 2, 'F');
    // Value
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...C.slate700);
    doc.text(String(typeof d.value === 'number' && d.value >= 1000 ? fmtRM(d.value) : d.value), x + labelW + barAreaW + 2, by + barH / 2 + 1.5);
  });
}

function drawVerticalBarChart(
  doc: jsPDF, x: number, y: number, w: number, h: number,
  data: { label: string; value: number; color: [number, number, number] }[]
) {
  const maxVal = Math.max(...data.map(d => d.value), 1);
  const barCount = data.length;
  const gap = 3;
  const barW = Math.min(14, (w - gap * (barCount + 1)) / barCount);
  const chartH = h - 18;

  // Baseline
  doc.setDrawColor(...C.slate300);
  doc.setLineWidth(0.3);
  doc.line(x, y + chartH, x + w, y + chartH);

  data.forEach((d, i) => {
    const bx = x + gap + i * (barW + gap);
    const barH = Math.max(2, (d.value / maxVal) * (chartH - 4));
    const by = y + chartH - barH;

    doc.setFillColor(...d.color);
    doc.roundedRect(bx, by, barW, barH, 1.5, 1.5, 'F');

    // Label
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    doc.setTextColor(...C.slate500);
    const truncLabel = d.label.length > 10 ? d.label.slice(0, 10) + '…' : d.label;
    doc.text(truncLabel, bx + barW / 2, y + chartH + 5, { align: 'center' });

    // Value on top
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.5);
    doc.setTextColor(...C.slate700);
    doc.text(fmtRM(d.value), bx + barW / 2, by - 2, { align: 'center' });
  });
}

function addPageFooter(doc: jsPDF, pageNum: number, totalPages: number) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  doc.setFillColor(248, 250, 252);
  doc.rect(0, ph - 12, pw, 12, 'F');
  doc.setDrawColor(...C.slate300);
  doc.setLineWidth(0.2);
  doc.line(10, ph - 12, pw - 10, ph - 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...C.slate500);
  doc.text('VARION AI — PMO Intelligence Platform', 14, ph - 5);
  doc.text(`Confidential | Generated ${new Date().toLocaleDateString('en-MY', { day: 'numeric', month: 'long', year: 'numeric' })}`, pw / 2, ph - 5, { align: 'center' });
  doc.text(`Page ${pageNum} of ${totalPages}`, pw - 14, ph - 5, { align: 'right' });
}

// ═══════════════════════════════════════
// MAIN EXPORT FUNCTION
// ═══════════════════════════════════════
export function downloadPdf(projects: Project[], title: string): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();

  // Pre-compute analytics
  const completed = projects.filter(p => p.status === 'Completed');
  const inProgress = projects.filter(p => p.status === 'In Progress');
  const pending = projects.filter(p => p.status === 'Pending');
  const active = projects.filter(p => p.status !== 'Completed');
  const delayed = projects.filter(isDelayed);
  const risky = projects.filter(isRisky);
  const unbilled = active.filter(isNotBilled);
  const overrun = projects.filter(isCostOverrun);

  const totalRev = projects.reduce((s, p) => s + (p.revenue || 0), 0);
  const totalGP = projects.reduce((s, p) => s + (p.grossProfit || 0), 0);
  const totalCost = projects.reduce((s, p) => s + (p.actualCost || 0), 0);
  const overallGPPct = totalRev > 0 ? totalGP / totalRev : 0;

  const picMap = getPICProjects(projects);
  const picArr = Object.entries(picMap).map(([name, pjs]) => ({ name, count: pjs.length, gp: pjs.reduce((s, p) => s + p.grossProfit, 0) })).sort((a, b) => b.count - a.count);
  const topGP = [...projects].filter(p => p.grossProfit > 0).sort((a, b) => b.grossProfit - a.grossProfit).slice(0, 8);
  const locMap: Record<string, number> = {};
  projects.forEach(p => { const l = p.location || 'Unknown'; locMap[l] = (locMap[l] || 0) + (p.revenue || 0); });
  const locArr = Object.entries(locMap).sort((a, b) => b[1] - a[1]).slice(0, 7);

  // ════════════════════════════════════
  // PAGE 1: COVER PAGE
  // ════════════════════════════════════
  // Background gradient simulation
  doc.setFillColor(...C.slate950);
  doc.rect(0, 0, pw, ph, 'F');

  // Decorative elements
  doc.setFillColor(99, 102, 241, 0.1);
  doc.circle(pw * 0.8, ph * 0.25, 60, 'F');
  doc.setFillColor(6, 182, 212, 0.08);
  doc.circle(pw * 0.2, ph * 0.7, 45, 'F');

  // Brand accent bar
  doc.setFillColor(...C.brand);
  doc.rect(0, 0, pw, 4, 'F');

  // Logo area
  doc.setFillColor(...C.brand);
  doc.roundedRect(pw / 2 - 15, 55, 30, 30, 8, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(...C.white);
  doc.text('V', pw / 2, 75, { align: 'center' });

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.setTextColor(...C.white);
  doc.text('VARION AI', pw / 2, 105, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(14);
  doc.setTextColor(...C.slate300);
  doc.text('PMO Intelligence Platform', pw / 2, 115, { align: 'center' });

  // Report title
  doc.setFillColor(...C.brand);
  doc.roundedRect(pw / 2 - 50, 130, 100, 0.8, 0.4, 0.4, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...C.white);
  doc.text(title, pw / 2, 148, { align: 'center' });

  // Meta info
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...C.slate500);
  doc.text(`Report Date: ${new Date().toLocaleDateString('en-MY', { day: 'numeric', month: 'long', year: 'numeric' })}`, pw / 2, 165, { align: 'center' });
  doc.text(`Total Projects: ${projects.length}  |  Active: ${active.length}  |  Completed: ${completed.length}`, pw / 2, 175, { align: 'center' });

  // Quick stats boxes on cover
  const boxY = 200;
  const boxW = 38;
  const boxGap = 6;
  const startX = (pw - (boxW * 4 + boxGap * 3)) / 2;

  const coverStats = [
    { label: 'Revenue', value: fmtRM(totalRev), color: C.cyan },
    { label: 'Gross Profit', value: fmtRM(totalGP), color: C.emerald },
    { label: 'GP Margin', value: fmtPct(overallGPPct), color: C.brand },
    { label: 'At Risk', value: String(risky.length), color: C.red },
  ];

  coverStats.forEach((st, i) => {
    const bx = startX + i * (boxW + boxGap);
    doc.setFillColor(30, 41, 59);
    doc.roundedRect(bx, boxY, boxW, 28, 3, 3, 'F');
    doc.setFillColor(...st.color);
    doc.roundedRect(bx, boxY, boxW, 3, 3, 3, 'F');
    doc.rect(bx, boxY + 1.5, boxW, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...C.white);
    doc.text(st.value, bx + boxW / 2, boxY + 15, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...C.slate500);
    doc.text(st.label, bx + boxW / 2, boxY + 22, { align: 'center' });
  });

  // Footer on cover
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...C.slate700);
  doc.text('Confidential — For internal use only', pw / 2, ph - 15, { align: 'center' });
  doc.text('Powered by Varion AI PMO Intelligence Platform', pw / 2, ph - 10, { align: 'center' });

  // ════════════════════════════════════
  // PAGE 2: EXECUTIVE SUMMARY + CHARTS
  // ════════════════════════════════════
  doc.addPage();

  // Header bar
  doc.setFillColor(...C.slate950);
  doc.rect(0, 0, pw, 20, 'F');
  doc.setFillColor(...C.brand);
  doc.rect(0, 0, pw, 2.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...C.white);
  doc.text('Executive Summary', 14, 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...C.slate500);
  doc.text(`${projects.length} projects analyzed`, pw - 14, 13, { align: 'right' });

  // KPI Cards Row
  const kpiY = 28;
  const kpiW = (pw - 28 - 12) / 6;
  const kpis = [
    { label: 'Total Projects', value: String(projects.length), color: C.brand },
    { label: 'Total Revenue', value: fmtRM(totalRev), color: C.cyan },
    { label: 'Gross Profit', value: fmtRM(totalGP), color: C.emerald },
    { label: 'Delayed', value: String(delayed.length), color: C.red },
    { label: 'Unbilled', value: String(unbilled.length), color: C.amber },
    { label: 'At Risk', value: String(risky.length), color: C.violet },
  ];
  kpis.forEach((kpi, i) => {
    drawKPICard(doc, 14 + i * (kpiW + 2), kpiY, kpiW, 28, kpi.label, kpi.value, kpi.color);
  });

  // Charts section
  const chartY = 64;
  const chartH = 60;
  const halfW = (pw - 28 - 8) / 2;

  // Status Distribution (Pie)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...C.slate800);
  doc.text('Status Distribution', 14, chartY);

  drawRoundedRect(doc, 14, chartY + 3, halfW, chartH, 3, C.slate100);

  const pieSlices = [
    { value: completed.length, color: C.emerald, label: `Completed (${completed.length})` },
    { value: inProgress.length, color: C.brand, label: `In Progress (${inProgress.length})` },
    { value: pending.length, color: C.amber, label: `Pending (${pending.length})` },
  ];
  drawPieChart(doc, 14 + halfW * 0.3, chartY + 3 + chartH / 2, 20, pieSlices);

  // Legend
  let legY = chartY + 18;
  pieSlices.forEach(sl => {
    doc.setFillColor(...sl.color);
    doc.circle(14 + halfW * 0.6 + 3, legY, 2, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...C.slate700);
    doc.text(sl.label, 14 + halfW * 0.6 + 8, legY + 1.5);
    legY += 10;
  });

  // PIC Workload (Horizontal Bar)
  const rightX = 14 + halfW + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...C.slate800);
  doc.text('PIC Workload', rightX, chartY);

  drawRoundedRect(doc, rightX, chartY + 3, halfW, chartH, 3, C.slate100);

  const picBarData = picArr.map(p => ({ label: p.name, value: p.count, color: C.brand }));
  drawHorizontalBarChart(doc, rightX + 4, chartY + 8, halfW - 8, chartH - 10, picBarData);

  // Top GP Projects (Vertical Bar)
  const chart2Y = chartY + chartH + 14;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...C.slate800);
  doc.text('Top Projects by Gross Profit', 14, chart2Y);

  drawRoundedRect(doc, 14, chart2Y + 3, halfW, chartH, 3, C.slate100);

  const gpBarData = topGP.slice(0, 6).map(p => ({
    label: p.name, value: p.grossProfit, color: C.emerald,
  }));
  drawVerticalBarChart(doc, 18, chart2Y + 6, halfW - 8, chartH - 6, gpBarData);

  // Revenue by Location (Vertical Bar)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...C.slate800);
  doc.text('Revenue by Location', rightX, chart2Y);

  drawRoundedRect(doc, rightX, chart2Y + 3, halfW, chartH, 3, C.slate100);

  const locBarData = locArr.slice(0, 6).map(([name, rev]) => ({
    label: name, value: rev, color: C.violet,
  }));
  drawVerticalBarChart(doc, rightX + 4, chart2Y + 6, halfW - 8, chartH - 6, locBarData);

  // PIC Performance Table
  const perfY = chart2Y + chartH + 14;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...C.slate800);
  doc.text('PIC Performance Summary', 14, perfY);

  (doc as any).autoTable({
    startY: perfY + 3,
    head: [['PIC', 'Projects', 'Active', 'Completed', 'Total GP (RM)', 'Avg GP%']],
    body: picArr.map(p => {
      const pjs = picMap[p.name];
      const actCount = pjs.filter(pr => pr.status !== 'Completed').length;
      const compCount = pjs.filter(pr => pr.status === 'Completed').length;
      const avgGPP = pjs.length > 0 ? pjs.reduce((s, pr) => s + pr.gpPercent, 0) / pjs.length : 0;
      return [p.name, p.count, actCount, compCount, p.gp.toLocaleString('en-MY', { maximumFractionDigits: 0 }), fmtPct(avgGPP)];
    }),
    theme: 'grid',
    headStyles: { fillColor: [...C.brand], textColor: [...C.white], fontSize: 7, fontStyle: 'bold' },
    bodyStyles: { fontSize: 7, textColor: [...C.slate800] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    styles: { cellPadding: 2, lineWidth: 0.1, lineColor: [...C.slate300] },
    margin: { left: 14, right: 14 },
  });

  // ════════════════════════════════════
  // PAGE 3: RISK ANALYSIS
  // ════════════════════════════════════
  doc.addPage();

  doc.setFillColor(...C.slate950);
  doc.rect(0, 0, pw, 20, 'F');
  doc.setFillColor(...C.red);
  doc.rect(0, 0, pw, 2.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...C.white);
  doc.text('Risk Analysis & Alerts', 14, 13);

  // Risk KPIs
  const riskKpis = [
    { label: 'Total At Risk', value: String(risky.length), color: C.red },
    { label: 'Delayed/Overdue', value: String(delayed.length), color: C.amber },
    { label: 'Unbilled Active', value: String(unbilled.length), color: C.violet },
    { label: 'Cost Overrun', value: String(overrun.length), color: C.red },
    { label: 'Low GP (<15%)', value: String(projects.filter(p => p.gpPercent > 0 && p.gpPercent < 0.15 && p.status !== 'Completed').length), color: C.amber },
  ];
  const rkpiW = (pw - 28 - 8) / 5;
  riskKpis.forEach((kpi, i) => {
    drawKPICard(doc, 14 + i * (rkpiW + 2), 26, rkpiW, 26, kpi.label, kpi.value, kpi.color);
  });

  // Risk Register Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...C.slate800);
  doc.text('Risk Register', 14, 60);

  if (risky.length > 0) {
    (doc as any).autoTable({
      startY: 63,
      head: [['Project', 'PIC', 'Status', 'Progress', 'GP (RM)', 'GP%', 'Risk Flags']],
      body: risky.map(p => [
        p.name,
        p.pic,
        p.status,
        fmtPct(p.progress),
        p.grossProfit.toLocaleString('en-MY', { maximumFractionDigits: 0 }),
        fmtPct(p.gpPercent),
        getRiskFlags(p).join(', '),
      ]),
      theme: 'grid',
      headStyles: { fillColor: [185, 28, 28], textColor: [...C.white], fontSize: 7, fontStyle: 'bold' },
      bodyStyles: { fontSize: 7, textColor: [...C.slate800] },
      alternateRowStyles: { fillColor: [254, 242, 242] },
      styles: { cellPadding: 2, lineWidth: 0.1, lineColor: [252, 165, 165] },
      margin: { left: 14, right: 14 },
      didParseCell: (data: any) => {
        // Red text for risk flags column
        if (data.column.index === 6 && data.section === 'body') {
          data.cell.styles.textColor = [185, 28, 28];
          data.cell.styles.fontStyle = 'bold';
        }
        // Red GP values
        if (data.column.index === 4 && data.section === 'body') {
          const val = parseFloat(String(data.cell.raw).replace(/,/g, ''));
          if (val < 0) { data.cell.styles.textColor = [239, 68, 68]; data.cell.styles.fontStyle = 'bold'; }
        }
      },
    });
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...C.slate500);
    doc.text('No risky projects identified.', 14, 70);
  }

  // ════════════════════════════════════
  // PAGE 4: FULL PROJECT TABLE
  // ════════════════════════════════════
  doc.addPage('landscape');

  doc.setFillColor(...C.slate950);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 20, 'F');
  doc.setFillColor(...C.brand);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 2.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...C.white);
  doc.text('Complete Project Register', 14, 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...C.slate500);
  doc.text(`${projects.length} projects | Total Revenue: ${fmtRM(totalRev)} | GP: ${fmtRM(totalGP)} (${fmtPct(overallGPPct)})`, doc.internal.pageSize.getWidth() - 14, 13, { align: 'right' });

  (doc as any).autoTable({
    startY: 24,
    head: [['#', 'Project', 'PIC', 'Location', 'Status', 'Progress', 'Revenue (RM)', 'Cost (RM)', 'GP (RM)', 'GP%', 'Risk Flags']],
    body: projects.map((p, i) => [
      i + 1,
      p.name || '',
      p.pic || '',
      p.location || '',
      p.status || '',
      fmtPct(p.progress),
      (p.revenue || 0).toLocaleString('en-MY', { maximumFractionDigits: 0 }),
      (p.actualCost || 0).toLocaleString('en-MY', { maximumFractionDigits: 0 }),
      (p.grossProfit || 0).toLocaleString('en-MY', { maximumFractionDigits: 0 }),
      fmtPct(p.gpPercent),
      getRiskFlags(p).join(', ') || '–',
    ]),
    theme: 'grid',
    tableWidth: 'auto',
    headStyles: { fillColor: [...C.brand], textColor: [...C.white], fontSize: 6.5, fontStyle: 'bold', halign: 'center' },
    bodyStyles: { fontSize: 6.5, textColor: [...C.slate800] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    styles: { cellPadding: 1.5, lineWidth: 0.1, lineColor: [...C.slate300], overflow: 'ellipsize' },
    columnStyles: {
      0: { halign: 'center', cellWidth: 8 },
      1: { cellWidth: 42 },
      2: { cellWidth: 16 },
      3: { cellWidth: 24 },
      4: { cellWidth: 18 },
      5: { halign: 'center', cellWidth: 15 },
      6: { halign: 'right', cellWidth: 24 },
      7: { halign: 'right', cellWidth: 24 },
      8: { halign: 'right', cellWidth: 22 },
      9: { halign: 'center', cellWidth: 12 },
      10: { cellWidth: 28, fontSize: 5.5 },
    },
    margin: { left: 14, right: 14 },
    didParseCell: (data: any) => {
      if (data.section === 'body') {
        // Negative GP red
        if (data.column.index === 8) {
          const val = parseFloat(String(data.cell.raw).replace(/,/g, ''));
          if (val < 0) { data.cell.styles.textColor = [239, 68, 68]; data.cell.styles.fontStyle = 'bold'; }
        }
        // Low GP% amber
        if (data.column.index === 9) {
          const rawText = String(data.cell.raw);
          const val = parseFloat(rawText);
          if (val > 0 && val < 15) { data.cell.styles.textColor = [217, 119, 6]; data.cell.styles.fontStyle = 'bold'; }
        }
        // Risk flags red
        if (data.column.index === 10 && data.cell.raw !== '–') {
          data.cell.styles.textColor = [185, 28, 28];
          data.cell.styles.fontStyle = 'bold';
        }
        // Status color coding
        if (data.column.index === 4) {
          const val = String(data.cell.raw).toLowerCase();
          if (val.includes('completed')) data.cell.styles.textColor = [5, 150, 105];
          else if (val.includes('progress')) data.cell.styles.textColor = [79, 70, 229];
          else data.cell.styles.textColor = [217, 119, 6];
        }
      }
    },
  });

  // ════════════════════════════════════
  // ADD PAGE NUMBERS TO ALL PAGES
  // ════════════════════════════════════
  const totalPages = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    addPageFooter(doc, i, totalPages);
  }

  doc.save(`Varion_PMO_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
}
