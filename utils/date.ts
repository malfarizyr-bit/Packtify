// Indonesian month abbreviations for date formatting
const MONTHS_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

/**
 * Formats an ISO date string "YYYY-MM-DD" into Indonesian format "20 Des 2026".
 * Returns empty string if input is invalid.
 */
export function formatDate(isoDate: string): string {
  if (!isoDate) return '';
  // Parse the date as local (avoid UTC offset issues by splitting manually)
  const parts = isoDate.split('T')[0].split('-');
  if (parts.length < 3) return '';
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1; // 0-indexed
  const day = parseInt(parts[2], 10);
  if (isNaN(year) || isNaN(month) || isNaN(day)) return '';
  if (month < 0 || month > 11) return '';
  return `${day} ${MONTHS_ID[month]} ${year}`;
}

/**
 * Converts a Date object to "YYYY-MM-DD" ISO date string (local date).
 */
export function toISODateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Parses "YYYY-MM-DD" into a local Date object (midnight local time).
 */
export function parseISODate(isoDate: string): Date | null {
  if (!isoDate) return null;
  const parts = isoDate.split('T')[0].split('-');
  if (parts.length < 3) return null;
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);
  if (isNaN(y) || isNaN(m) || isNaN(d)) return null;
  return new Date(y, m, d);
}
