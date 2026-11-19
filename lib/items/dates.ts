/**
 * Pure date utility functions for Life Admin Autopilot.
 * Operates on YYYY-MM-DD strings and Date objects without external libraries.
 */

export function parseISODate(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatISODate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getTodayISODate(): string {
  const now = new Date();
  return formatISODate(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}

export function addDays(dateStr: string, days: number): string {
  const d = parseISODate(dateStr);
  d.setUTCDate(d.getUTCDate() + days);
  return formatISODate(d);
}

/**
 * Adds months while properly clamping days if target month has fewer days.
 * E.g., Jan 31 + 1 month -> Feb 28 (or 29).
 */
export function addMonthsClamped(dateStr: string, months: number): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  // Month is 0-indexed in JS Date
  const targetYear = year + Math.floor((month - 1 + months) / 12);
  const targetMonth = ((month - 1 + months) % 12 + 12) % 12; // 0-11

  // Last day of target month (day 0 of targetMonth + 1)
  const daysInTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, daysInTargetMonth);

  return formatISODate(new Date(Date.UTC(targetYear, targetMonth, clampedDay)));
}

/**
 * Adds years while properly clamping (e.g. Feb 29 on leap year -> Feb 28 on non-leap year).
 */
export function addYearsClamped(dateStr: string, years: number): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const targetYear = year + years;

  const daysInTargetMonth = new Date(Date.UTC(targetYear, month, 0)).getUTCDate();
  const clampedDay = Math.min(day, daysInTargetMonth);

  return formatISODate(new Date(Date.UTC(targetYear, month - 1, clampedDay)));
}

/**
 * Generates default reminder dates:
 * - 7 days before
 * - 1 day before
 * - On due date
 * Only includes dates >= today (or referenceDate).
 */
export function calculateReminderDates(dueDateStr: string, referenceDateStr?: string): string[] {
  const today = referenceDateStr ?? getTodayISODate();
  const candidates = [
    addDays(dueDateStr, -7),
    addDays(dueDateStr, -1),
    dueDateStr,
  ];

  // Remove duplicates and only keep dates that are >= today (or due date if overdue)
  const uniqueDates = Array.from(new Set(candidates));
  const valid = uniqueDates.filter((d) => d >= today || d === dueDateStr);
  valid.sort();
  return valid;
}
