export function fmtCurrency(n: number | null | undefined, dec = 0): string {
  if (n == null || isNaN(n)) return '–';
  if (Math.abs(n) >= 1e6) return `RM ${(n / 1e6).toFixed(2)}M`;
  if (Math.abs(n) >= 1e3) return `RM ${(n / 1e3).toFixed(1)}K`;
  return `RM ${n.toFixed(dec)}`;
}

export function fmtPercent(n: number | null | undefined): string {
  if (n == null || isNaN(n)) return '–';
  return `${(n * 100).toFixed(1)}%`;
}

export function fmtNumber(n: number | null | undefined): string {
  if (n == null || isNaN(n)) return '–';
  return n.toLocaleString('en-MY', { maximumFractionDigits: 0 });
}
