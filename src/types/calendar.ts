export type CalendarView = 'month' | 'week' | 'day' | 'agenda';

export type CalendarId = 'work' | 'focus' | 'external' | 'personal' | 'deadlines';

export type EventType = 'meeting' | 'event' | 'focus' | 'deadline';

export type RecurrenceFrequency = 'none' | 'daily' | 'weekdays' | 'weekly' | 'biweekly' | 'monthly';

export type RsvpStatus = 'accepted' | 'maybe' | 'declined' | 'pending';

export type ReminderMinutes = 0 | 5 | 15 | 30 | 60 | 1440;

export interface Attendee {
  id: string;
  name: string;
  email: string;
  status: RsvpStatus;
}

export interface CalendarCategory {
  id: CalendarId;
  name: string;
  description: string;
  dotClass: string;
  bgClass: string;
  bgHoverClass: string;
  borderClass: string;
  textClass: string;
  mutedTextClass: string;
  swatchHex: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  type: EventType;
  calendarId: CalendarId;
  /** YYYY-MM-DD in local time */
  date: string;
  /** Minutes from midnight (0 - 1440). Ignored when allDay is true. */
  startMinutes: number;
  /** Minutes from midnight (0 - 1440), must be > startMinutes. */
  endMinutes: number;
  allDay: boolean;
  location: string;
  meetingUrl: string;
  description: string;
  attendees: Attendee[];
  recurrence: RecurrenceFrequency;
  /** Optional inclusive end date (YYYY-MM-DD) for recurring series */
  recurrenceEndDate?: string;
  reminderMinutes: ReminderMinutes | null;
  myRsvp: RsvpStatus;
  createdAt: string;
  updatedAt: string;
}

/**
 * Concrete rendered instance of a CalendarEvent on a specific date.
 * Non-recurring events produce a single occurrence matching event.date.
 */
export interface CalendarOccurrence {
  occurrenceId: string;
  event: CalendarEvent;
  date: string;
  isRecurringInstance: boolean;
}

export interface EventDraft {
  id?: string;
  title: string;
  type: EventType;
  calendarId: CalendarId;
  date: string;
  startMinutes: number;
  endMinutes: number;
  allDay: boolean;
  location: string;
  meetingUrl: string;
  description: string;
  attendees: Attendee[];
  recurrence: RecurrenceFrequency;
  recurrenceEndDate?: string;
  reminderMinutes: ReminderMinutes | null;
  myRsvp: RsvpStatus;
}
