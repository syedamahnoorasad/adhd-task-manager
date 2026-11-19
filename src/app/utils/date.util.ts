const MS_PER_DAY = 24 * 60 * 60 * 1000;

function parseIsoDate(isoDate: string | null | undefined): Date | null {
  const [year, month, day] = (isoDate ?? '').split('-').map(Number);
  if (!year || !month || !day) {
    return null;
  }
  return new Date(year, month - 1, day);
}

/** Turns "2026-11-25" into "nov 25". Returns an empty string when there is no date. */
export function formatShortDate(isoDate: string | null | undefined): string {
  const date = parseIsoDate(isoDate);
  if (!date) {
    return '';
  }
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toLowerCase();
}

/** Turns "2026-11-25" into "Due Nov 25" (the exact date). Empty string when there is no date. */
export function formatDueOn(isoDate: string | null | undefined): string {
  const date = parseIsoDate(isoDate);
  if (!date) {
    return '';
  }
  return 'Due ' + date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/**
 * Turns a due date into how far away it is: "Due today", "Due in 3 days",
 * "Due in 2 weeks", "Due in 1 month". Past dates read "Overdue by 2 days".
 * Empty string when there is no date.
 */
export function formatDueIn(isoDate: string | null | undefined, today: Date = new Date()): string {
  const due = parseIsoDate(isoDate);
  if (!due) {
    return '';
  }
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const days = Math.round((due.getTime() - startOfToday.getTime()) / MS_PER_DAY);

  if (days === 0) {
    return 'Due today';
  }
  if (days < 0) {
    return `Overdue by ${plural(-days, 'day')}`;
  }
  if (days < 7) {
    return `Due in ${plural(days, 'day')}`;
  }
  if (days < 30) {
    return `Due in ${plural(Math.floor(days / 7), 'week')}`;
  }
  return `Due in ${plural(Math.floor(days / 30), 'month')}`;
}

/**
 * Same as formatDueIn, plus the exact date in brackets, e.g. "Due in 6 days (Nov 25)".
 * The year is added only when the date isn't in the current year.
 */
export function formatDueInWithDate(
  isoDate: string | null | undefined,
  today: Date = new Date(),
): string {
  const due = parseIsoDate(isoDate);
  if (!due) {
    return '';
  }
  const options: Intl.DateTimeFormatOptions =
    due.getFullYear() === today.getFullYear()
      ? { month: 'short', day: 'numeric' }
      : { month: 'short', day: 'numeric', year: 'numeric' };
  return `${formatDueIn(isoDate, today)} (${due.toLocaleDateString('en-US', options)})`;
}

function plural(count: number, unit: string): string {
  return `${count} ${unit}${count === 1 ? '' : 's'}`;
}
