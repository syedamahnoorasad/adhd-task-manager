import { Category } from '../models/category.model';

/** One calendar event: an all-day entry on its due date. */
export interface CalendarEvent {
  uid: string;
  title: string;
  description: string;
  date: string; // yyyy-mm-dd
}

/** True when the card (or any of its sub-tasks) has a due date, so there is something to add. */
export function hasCalendarEvents(category: Category): boolean {
  return buildEvents(category).length > 0;
}

export function getCalendarEvents(category: Category): CalendarEvent[] {
  return buildEvents(category);
}

/** A link that opens Google Calendar's "new event" screen, filled in. */
export function googleCalendarUrl(event: CalendarEvent): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${compactDate(event.date)}/${nextDay(event.date)}`,
    details: event.description,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** A link that opens Outlook's "new event" screen, filled in. */
export function outlookCalendarUrl(event: CalendarEvent): string {
  const end = nextDay(event.date);
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: event.title,
    startdt: event.date,
    enddt: `${end.slice(0, 4)}-${end.slice(4, 6)}-${end.slice(6)}`,
    allday: 'true',
    // Outlook's text box is HTML, so plain line breaks would be squashed into one line
    body: event.description
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br>'),
  });
  return `https://outlook.office.com/calendar/0/deeplink/compose?${params}`;
}

/** "2026-11-27" -> "Nov 27, 2026" */
function readableDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/** The text of a card's event: every sub-task, each with its own due date. */
function stepsDescription(category: Category): string {
  if (category.subTasks.length === 0) {
    return 'Due date for this whole project.';
  }
  const steps = category.subTasks.map(
    (subTask) =>
      `• ${subTask.text} (${subTask.dueDate ? 'due ' + readableDate(subTask.dueDate) : 'no due date'})`,
  );
  return ['Subtasks:', ...steps].join('\n');
}

function buildEvents(category: Category): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  if (category.dueDate) {
    events.push({
      uid: `category-${category.id}`,
      title: category.title,
      description: stepsDescription(category),
      date: category.dueDate,
    });
  }
  for (const subTask of category.subTasks) {
    if (subTask.dueDate) {
      events.push({
        uid: `category-${category.id}-step-${subTask.id}`,
        title: `${subTask.text} (${category.title})`,
        description: `A step of "${category.title}".\nDue ${readableDate(subTask.dueDate)}.`,
        date: subTask.dueDate,
      });
    }
  }
  return events;
}

/** "2026-11-25" -> "20261125" */
function compactDate(isoDate: string): string {
  return isoDate.replaceAll('-', '');
}

/** The day after, as "20261126": all-day events end the day after they start. */
function nextDay(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  return next.toISOString().slice(0, 10).replaceAll('-', '');
}

function escapeText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Calendar files may not have lines longer than 75 characters; longer ones continue on the next line. */
function fold(line: string): string {
  const parts: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    parts.push(rest.slice(0, 74));
    rest = ' ' + rest.slice(74);
  }
  parts.push(rest);
  return parts.join('\r\n');
}

/** Builds a standard .ics file: an all-day event per due date, each with two built-in reminders. */
export function buildIcs(category: Category): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//anti-time-blindness board//EN', 'CALSCALE:GREGORIAN'];
  for (const event of buildEvents(category)) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${event.uid}@anti-time-blindness-board`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compactDate(event.date)}`,
      `DTEND;VALUE=DATE:${nextDay(event.date)}`,
      `SUMMARY:${escapeText(event.title)}`,
      `DESCRIPTION:${escapeText(event.description)}`,
      // all-day events start at midnight: -15h = 9am the day before, +9h = 9am on the day
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(event.title)} is due tomorrow`,
      'TRIGGER:-PT15H',
      'END:VALARM',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(event.title)} is due today`,
      'TRIGGER:PT9H',
      'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

/** Downloads the calendar file for a card; opening it adds the events to the user's calendar app. */
export function downloadIcs(category: Category): void {
  const blob = new Blob([buildIcs(category)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const name = category.title.trim().replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '') || 'project';
  link.href = url;
  link.download = `${name}.ics`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
