import { CalendarEvent } from '../types/calendar';
import { addDays, fromDateKey, pad2, toDateKey } from './dateUtils';

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function formatIcsLocalDateTime(dateKey: string, minutes: number): string {
  const d = fromDateKey(dateKey);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}T${pad2(h)}${pad2(m)}00`;
}

function formatIcsDateOnly(dateKey: string): string {
  return dateKey.replace(/-/g, '');
}

function buildRrule(event: CalendarEvent): string | null {
  switch (event.recurrence) {
    case 'daily':
      return 'RRULE:FREQ=DAILY';
    case 'weekdays':
      return 'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR';
    case 'weekly':
      return 'RRULE:FREQ=WEEKLY';
    case 'biweekly':
      return 'RRULE:FREQ=WEEKLY;INTERVAL=2';
    case 'monthly':
      return 'RRULE:FREQ=MONTHLY';
    default:
      return null;
  }
}

export function generateIcsContent(events: CalendarEvent[], calendarName = 'Cadence Calendar'): string {
  const now = new Date();
  const dtStamp = `${now.getUTCFullYear()}${pad2(now.getUTCMonth() + 1)}${pad2(now.getUTCDate())}T${pad2(now.getUTCHours())}${pad2(now.getUTCMinutes())}${pad2(now.getUTCSeconds())}Z`;

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Cadence//Calendar Scheduler//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(calendarName)}`,
  ];

  for (const event of events) {
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${event.id}@cadence.local`);
    lines.push(`DTSTAMP:${dtStamp}`);

    if (event.allDay) {
      const nextDateKey = toDateKey(addDays(fromDateKey(event.date), 1));
      lines.push(`DTSTART;VALUE=DATE:${formatIcsDateOnly(event.date)}`);
      lines.push(`DTEND;VALUE=DATE:${formatIcsDateOnly(nextDateKey)}`);
    } else {
      lines.push(`DTSTART:${formatIcsLocalDateTime(event.date, event.startMinutes)}`);
      lines.push(`DTEND:${formatIcsLocalDateTime(event.date, event.endMinutes)}`);
    }

    lines.push(`SUMMARY:${escapeIcsText(event.title)}`);

    const descriptionParts: string[] = [];
    if (event.description.trim()) descriptionParts.push(event.description.trim());
    if (event.meetingUrl.trim()) descriptionParts.push(`Meeting link: ${event.meetingUrl.trim()}`);
    if (descriptionParts.length > 0) {
      lines.push(`DESCRIPTION:${escapeIcsText(descriptionParts.join('\n\n'))}`);
    }

    if (event.location.trim()) {
      lines.push(`LOCATION:${escapeIcsText(event.location.trim())}`);
    }

    const rrule = buildRrule(event);
    if (rrule) {
      if (event.recurrenceEndDate) {
        lines.push(`${rrule};UNTIL=${formatIcsDateOnly(event.recurrenceEndDate)}T235959Z`);
      } else {
        lines.push(rrule);
      }
    }

    for (const attendee of event.attendees) {
      if (attendee.email) {
        lines.push(`ATTENDEE;CN=${escapeIcsText(attendee.name || attendee.email)}:mailto:${attendee.email}`);
      }
    }

    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadIcsFile(filename: string, events: CalendarEvent[]): void {
  const safeName = filename.toLowerCase().replace(/[^a-z0-9-_]+/g, '-').replace(/^-|-$/g, '') || 'calendar';
  const content = generateIcsContent(events);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Ensures meeting links only navigate over safe http/https protocols.
 */
export function getSafeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
