import { CalendarEvent, CalendarOccurrence } from '../types/calendar';

export const DAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const DAY_NAMES_MIN = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;
export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;
export const MONTH_NAMES_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export function pad2(n: number): string {
  return String(Math.floor(n)).padStart(2, '0');
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
  next.setDate(next.getDate() + days);
  return next;
}

export function addMonths(date: Date, months: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0);
  next.setMonth(next.getMonth() + months);
  const maxDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(date.getDate(), maxDay));
  return next;
}

export function startOfWeek(date: Date): Date {
  const d = startOfDay(date);
  return addDays(d, -d.getDay());
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

export function getMonthGridDays(anchor: Date): Date[] {
  const firstOfMonth = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const gridStart = startOfWeek(firstOfMonth);
  const days: Date[] = [];
  for (let i = 0; i < 42; i++) {
    days.push(addDays(gridStart, i));
  }
  return days;
}

export function getWeekDays(anchor: Date): Date[] {
  const start = startOfWeek(anchor);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function diffDays(a: Date, b: Date): number {
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcA - utcB) / 86400000);
}

export function minutesToTimeInput(minutes: number): string {
  const clamped = Math.max(0, Math.min(1439, Math.round(minutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${pad2(h)}:${pad2(m)}`;
}

export function timeInputToMinutes(value: string): number {
  const [hStr, mStr] = value.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 540;
  return Math.max(0, Math.min(1440, h * 60 + m));
}

export function formatMinutesLabel(minutes: number, compact = false): string {
  const clamped = Math.max(0, Math.min(1440, minutes));
  if (clamped === 1440) return '12 AM';
  const h24 = Math.floor(clamped / 60);
  const m = clamped % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  if (compact && m === 0) return `${h12} ${suffix}`;
  return `${h12}:${pad2(m)} ${suffix}`;
}

export function formatTimeRange(startMinutes: number, endMinutes: number, allDay: boolean): string {
  if (allDay) return 'All day';
  return `${formatMinutesLabel(startMinutes)} – ${formatMinutesLabel(endMinutes)}`;
}

export function formatDuration(startMinutes: number, endMinutes: number, allDay: boolean): string {
  if (allDay) return 'All day';
  const diff = Math.max(0, endMinutes - startMinutes);
  const hours = Math.floor(diff / 60);
  const mins = diff % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function formatFullDate(dateKey: string): string {
  const d = fromDateKey(dateKey);
  return `${DAY_NAMES_SHORT[d.getDay()]}, ${MONTH_NAMES_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function formatHeaderRange(view: 'month' | 'week' | 'day' | 'agenda', anchor: Date): string {
  if (view === 'month') {
    return `${MONTH_NAMES[anchor.getMonth()]} ${anchor.getFullYear()}`;
  }
  if (view === 'day') {
    return `${DAY_NAMES_SHORT[anchor.getDay()]}, ${MONTH_NAMES[anchor.getMonth()]} ${anchor.getDate()}, ${anchor.getFullYear()}`;
  }
  if (view === 'week') {
    const days = getWeekDays(anchor);
    const first = days[0];
    const last = days[6];
    if (first.getMonth() === last.getMonth()) {
      return `${MONTH_NAMES[first.getMonth()]} ${first.getDate()}–${last.getDate()}, ${first.getFullYear()}`;
    }
    if (first.getFullYear() === last.getFullYear()) {
      return `${MONTH_NAMES_SHORT[first.getMonth()]} ${first.getDate()} – ${MONTH_NAMES_SHORT[last.getMonth()]} ${last.getDate()}, ${first.getFullYear()}`;
    }
    return `${MONTH_NAMES_SHORT[first.getMonth()]} ${first.getDate()}, ${first.getFullYear()} – ${MONTH_NAMES_SHORT[last.getMonth()]} ${last.getDate()}, ${last.getFullYear()}`;
  }
  return `${MONTH_NAMES[anchor.getMonth()]} ${anchor.getFullYear()}`;
}

/**
 * Expands a list of events (including recurring ones) into concrete occurrences
 * within the inclusive [rangeStart, rangeEnd] date window.
 */
export function expandEventsInRange(
  events: CalendarEvent[],
  rangeStart: Date,
  rangeEnd: Date,
): CalendarOccurrence[] {
  const startDay = startOfDay(rangeStart);
  const endDay = startOfDay(rangeEnd);
  const occurrences: CalendarOccurrence[] = [];

  for (const event of events) {
    const baseDate = fromDateKey(event.date);
    const seriesEnd = event.recurrenceEndDate ? startOfDay(fromDateKey(event.recurrenceEndDate)) : endDay;
    const effectiveEnd = seriesEnd < endDay ? seriesEnd : endDay;

    if (baseDate > effectiveEnd) continue;

    if (event.recurrence === 'none') {
      if (baseDate >= startDay && baseDate <= effectiveEnd) {
        occurrences.push({
          occurrenceId: `${event.id}::${event.date}`,
          event,
          date: event.date,
          isRecurringInstance: false,
        });
      }
      continue;
    }

    // Iterate conservatively from max(baseDate, startDay) or step cleanly
    if (event.recurrence === 'monthly') {
      let cursor = new Date(baseDate.getFullYear(), baseDate.getMonth(), 1);
      const targetDay = baseDate.getDate();
      let safety = 0;
      while (cursor <= effectiveEnd && safety < 240) {
        safety++;
        const maxDay = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
        const candidate = new Date(cursor.getFullYear(), cursor.getMonth(), Math.min(targetDay, maxDay));
        if (candidate >= baseDate && candidate >= startDay && candidate <= effectiveEnd) {
          const dateKey = toDateKey(candidate);
          occurrences.push({
            occurrenceId: `${event.id}::${dateKey}`,
            event,
            date: dateKey,
            isRecurringInstance: dateKey !== event.date,
          });
        }
        cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
      }
      continue;
    }

    let cursor = baseDate < startDay ? startDay : baseDate;
    let safety = 0;
    while (cursor <= effectiveEnd && safety < 400) {
      safety++;
      const daysSince = diffDays(cursor, baseDate);
      const dow = cursor.getDay();
      let matches = false;

      if (event.recurrence === 'daily') {
        matches = daysSince >= 0;
      } else if (event.recurrence === 'weekdays') {
        matches = daysSince >= 0 && dow >= 1 && dow <= 5;
      } else if (event.recurrence === 'weekly') {
        matches = daysSince >= 0 && daysSince % 7 === 0;
      } else if (event.recurrence === 'biweekly') {
        matches = daysSince >= 0 && daysSince % 14 === 0;
      }

      if (matches) {
        const dateKey = toDateKey(cursor);
        occurrences.push({
          occurrenceId: `${event.id}::${dateKey}`,
          event,
          date: dateKey,
          isRecurringInstance: dateKey !== event.date,
        });
      }
      cursor = addDays(cursor, 1);
    }
  }

  occurrences.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.event.allDay !== b.event.allDay) return a.event.allDay ? -1 : 1;
    if (a.event.startMinutes !== b.event.startMinutes) return a.event.startMinutes - b.event.startMinutes;
    return a.event.title.localeCompare(b.event.title);
  });

  return occurrences;
}

export interface PositionedOccurrence {
  occurrence: CalendarOccurrence;
  column: number;
  totalColumns: number;
}

/**
 * Groups overlapping timed occurrences on the same day into side-by-side columns
 * so concurrent meetings remain readable and clickable.
 */
export function layoutDayOccurrences(occurrences: CalendarOccurrence[]): PositionedOccurrence[] {
  const timed = occurrences
    .filter((o) => !o.event.allDay)
    .sort((a, b) => {
      if (a.event.startMinutes !== b.event.startMinutes) {
        return a.event.startMinutes - b.event.startMinutes;
      }
      return b.event.endMinutes - a.event.endMinutes;
    });

  if (timed.length === 0) return [];

  const clusters: CalendarOccurrence[][] = [];
  let currentCluster: CalendarOccurrence[] = [];
  let clusterEnd = -1;

  for (const occ of timed) {
    if (currentCluster.length === 0) {
      currentCluster.push(occ);
      clusterEnd = occ.event.endMinutes;
    } else if (occ.event.startMinutes < clusterEnd) {
      currentCluster.push(occ);
      clusterEnd = Math.max(clusterEnd, occ.event.endMinutes);
    } else {
      clusters.push(currentCluster);
      currentCluster = [occ];
      clusterEnd = occ.event.endMinutes;
    }
  }
  if (currentCluster.length > 0) clusters.push(currentCluster);

  const result: PositionedOccurrence[] = [];

  for (const cluster of clusters) {
    const columnEnds: number[] = [];
    const assignments: { occ: CalendarOccurrence; col: number }[] = [];

    for (const occ of cluster) {
      let placedCol = columnEnds.findIndex((end) => end <= occ.event.startMinutes);
      if (placedCol === -1) {
        placedCol = columnEnds.length;
        columnEnds.push(occ.event.endMinutes);
      } else {
        columnEnds[placedCol] = occ.event.endMinutes;
      }
      assignments.push({ occ, col: placedCol });
    }

    const totalCols = Math.max(1, columnEnds.length);
    for (const { occ, col } of assignments) {
      result.push({
        occurrence: occ,
        column: col,
        totalColumns: totalCols,
      });
    }
  }

  return result;
}

export function findConflictingOccurrences(
  events: CalendarEvent[],
  draft: { id?: string; date: string; startMinutes: number; endMinutes: number; allDay: boolean },
): CalendarOccurrence[] {
  if (draft.allDay) return [];
  const dayDate = fromDateKey(draft.date);
  const sameDay = expandEventsInRange(events, dayDate, dayDate);
  return sameDay.filter((occ) => {
    if (occ.event.id === draft.id) return false;
    if (occ.event.allDay) return false;
    return draft.startMinutes < occ.event.endMinutes && draft.endMinutes > occ.event.startMinutes;
  });
}

export function computeFreeSlots(
  occurrences: CalendarOccurrence[],
  dayStartMinutes = 8 * 60,
  dayEndMinutes = 19 * 60,
): Array<{ startMinutes: number; endMinutes: number }> {
  const timed = occurrences
    .filter((o) => !o.event.allDay && o.event.endMinutes > dayStartMinutes && o.event.startMinutes < dayEndMinutes)
    .map((o) => ({
      start: Math.max(dayStartMinutes, o.event.startMinutes),
      end: Math.min(dayEndMinutes, o.event.endMinutes),
    }))
    .sort((a, b) => a.start - b.start);

  const merged: Array<{ start: number; end: number }> = [];
  for (const seg of timed) {
    if (merged.length === 0 || seg.start > merged[merged.length - 1].end) {
      merged.push({ ...seg });
    } else {
      merged[merged.length - 1].end = Math.max(merged[merged.length - 1].end, seg.end);
    }
  }

  const free: Array<{ startMinutes: number; endMinutes: number }> = [];
  let cursor = dayStartMinutes;
  for (const seg of merged) {
    if (seg.start - cursor >= 30) {
      free.push({ startMinutes: cursor, endMinutes: seg.start });
    }
    cursor = Math.max(cursor, seg.end);
  }
  if (dayEndMinutes - cursor >= 30) {
    free.push({ startMinutes: cursor, endMinutes: dayEndMinutes });
  }
  return free;
}
