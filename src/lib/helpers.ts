/**
 * Shared utility functions used across the platform.
 * Import from '@/lib/helpers' instead of duplicating in each page.
 */

/** Calculate the number of days between two dates (midnight-aligned). */
export function daysBetween(d1: Date, d2: Date): number {
  const t1 = new Date(d1).setHours(0, 0, 0, 0)
  const t2 = new Date(d2).setHours(0, 0, 0, 0)
  return Math.round((t2 - t1) / (1000 * 60 * 60 * 24))
}

/** Format a date string (YYYY-MM-DD) to short Spanish locale. */
export function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('es-CL', { month: 'short', day: 'numeric' })
}

/** Format a number as Chilean pesos. */
export function formatCLP(n: number): string {
  return '$' + Math.round(n).toLocaleString('es-CL')
}

/** Format a percentage value. */
export function formatPercent(n: number, decimals = 1): string {
  return n.toFixed(decimals) + '%'
}

/** Check if a date falls on a weekend. */
export function isWeekend(d: Date): boolean {
  const day = d.getDay()
  return day === 0 || day === 6
}
