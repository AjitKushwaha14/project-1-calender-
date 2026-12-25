import { CalendarCategory, CalendarEvent, CalendarId } from '../types/calendar';
import { addDays, startOfWeek, toDateKey } from '../utils/dateUtils';

export const STORAGE_KEY = 'cadence_calendar_events_v1';

export const CALENDAR_CATEGORIES: CalendarCategory[] = [
  {
    id: 'work',
    name: 'Team Meetings',
    description: 'Standups, reviews, and internal syncs',
    dotClass: 'bg-blue-500',
    bgClass: 'bg-blue-500/15',
    bgHoverClass: 'hover:bg-blue-500/25',
    borderClass: 'border-blue-500/25 border-l-2 border-l-[#3b82f6]',
    textClass: 'text-[#93c5fd]',
    mutedTextClass: 'text-blue-300/80',
    swatchHex: '#3b82f6',
  },
  {
    id: 'focus',
    name: 'Focus Time',
    description: 'Protected deep work and planning blocks',
    dotClass: 'bg-emerald-500',
    bgClass: 'bg-emerald-500/15',
    bgHoverClass: 'hover:bg-emerald-500/25',
    borderClass: 'border-emerald-500/25 border-l-2 border-l-[#10b981]',
    textClass: 'text-[#6ee7b7]',
    mutedTextClass: 'text-emerald-300/80',
    swatchHex: '#10b981',
  },
  {
    id: 'external',
    name: 'Client & Partners',
    description: 'Customer calls, demos, and interviews',
    dotClass: 'bg-purple-500',
    bgClass: 'bg-purple-500/15',
    bgHoverClass: 'hover:bg-purple-500/25',
    borderClass: 'border-purple-500/25 border-l-2 border-l-[#a855f7]',
    textClass: 'text-[#d8b4fe]',
    mutedTextClass: 'text-purple-300/80',
    swatchHex: '#a855f7',
  },
  {
    id: 'personal',
    name: 'Personal',
    description: 'Appointments, errands, and reminders',
    dotClass: 'bg-amber-500',
    bgClass: 'bg-amber-500/15',
    bgHoverClass: 'hover:bg-amber-500/25',
    borderClass: 'border-amber-500/25 border-l-2 border-l-[#f59e0b]',
    textClass: 'text-[#fcd34d]',
    mutedTextClass: 'text-amber-300/80',
    swatchHex: '#f59e0b',
  },
  {
    id: 'deadlines',
    name: 'Milestones',
    description: 'Launches, reviews, and hard deadlines',
    dotClass: 'bg-red-500',
    bgClass: 'bg-red-500/15',
    bgHoverClass: 'hover:bg-red-500/25',
    borderClass: 'border-red-500/25 border-l-2 border-l-[#ef4444]',
    textClass: 'text-[#fca5a5]',
    mutedTextClass: 'text-red-300/80',
    swatchHex: '#ef4444',
  },
];

export const CATEGORY_MAP: Record<CalendarId, CalendarCategory> = CALENDAR_CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat.id] = cat;
    return acc;
  },
  {} as Record<CalendarId, CalendarCategory>,
);

export const EVENT_TYPE_LABELS: Record<CalendarEvent['type'], string> = {
  meeting: 'Meeting',
  event: 'Event',
  focus: 'Focus block',
  deadline: 'Deadline',
};

export const RECURRENCE_LABELS: Record<CalendarEvent['recurrence'], string> = {
  none: 'Does not repeat',
  daily: 'Daily',
  weekdays: 'Every weekday (Mon–Fri)',
  weekly: 'Weekly',
  biweekly: 'Every 2 weeks',
  monthly: 'Monthly',
};

export const REMINDER_OPTIONS = [
  { value: null, label: 'No reminder' },
  { value: 0, label: 'At start time' },
  { value: 5, label: '5 minutes before' },
  { value: 15, label: '15 minutes before' },
  { value: 30, label: '30 minutes before' },
  { value: 60, label: '1 hour before' },
  { value: 1440, label: '1 day before' },
] as const;

export function createInitialEvents(anchor: Date = new Date()): CalendarEvent[] {
  const weekStart = startOfWeek(anchor);
  const nowIso = new Date().toISOString();
  const d = (offsetFromWeekStart: number) => toDateKey(addDays(weekStart, offsetFromWeekStart));
  const todayKey = toDateKey(anchor);
  const tomorrowKey = toDateKey(addDays(anchor, 1));

  return [
    {
      id: 'evt-standup',
      title: 'Product Engineering Standup',
      type: 'meeting',
      calendarId: 'work',
      date: d(1),
      startMinutes: 9 * 60 + 30,
      endMinutes: 10 * 60,
      allDay: false,
      location: 'Room 3B · Zoom',
      meetingUrl: 'https://meet.google.com/abc-defg-hij',
      description: 'Quick round-robin on sprint blockers, rollout readiness, and QA status.',
      attendees: [
        { id: 'a1', name: 'Elena Rostova', email: 'elena@cadence.app', status: 'accepted' },
        { id: 'a2', name: 'Marcus Chen', email: 'marcus@cadence.app', status: 'accepted' },
        { id: 'a3', name: 'Priya Nair', email: 'priya@cadence.app', status: 'maybe' },
      ],
      recurrence: 'weekdays',
      reminderMinutes: 15,
      myRsvp: 'accepted',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'evt-deep-work',
      title: 'Q1 Roadmap Drafting',
      type: 'focus',
      calendarId: 'focus',
      date: todayKey,
      startMinutes: 10 * 60 + 30,
      endMinutes: 12 * 60,
      allDay: false,
      location: 'Desk — Do Not Disturb',
      meetingUrl: '',
      description: 'Finalize staffing estimates and sequence platform milestones ahead of leadership review.',
      attendees: [],
      recurrence: 'none',
      reminderMinutes: 15,
      myRsvp: 'accepted',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'evt-client-demo',
      title: 'Northwind Onboarding Demo',
      type: 'meeting',
      calendarId: 'external',
      date: todayKey,
      startMinutes: 14 * 60,
      endMinutes: 15 * 60,
      allDay: false,
      location: 'Video Conference',
      meetingUrl: 'https://zoom.us/j/94812034812',
      description: 'Walk through workspace permissions, SSO setup, and migration timeline with the Northwind IT team.',
      attendees: [
        { id: 'a4', name: 'Daniel Brooks', email: 'dbrooks@northwind.example', status: 'accepted' },
        { id: 'a5', name: 'Hannah Lindqvist', email: 'hlindqvist@northwind.example', status: 'pending' },
      ],
      recurrence: 'none',
      reminderMinutes: 30,
      myRsvp: 'accepted',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'evt-design-crit',
      title: 'Design System Critique',
      type: 'meeting',
      calendarId: 'work',
      date: tomorrowKey,
      startMinutes: 11 * 60,
      endMinutes: 12 * 60,
      allDay: false,
      location: 'Studio A',
      meetingUrl: 'https://meet.google.com/xyz-uvwx-rst',
      description: 'Review mobile navigation spacing, table density rules, and empty-state patterns.',
      attendees: [
        { id: 'a6', name: 'Samira Patel', email: 'samira@cadence.app', status: 'accepted' },
        { id: 'a7', name: 'Lucas Meyer', email: 'lucas@cadence.app', status: 'accepted' },
      ],
      recurrence: 'weekly',
      reminderMinutes: 15,
      myRsvp: 'accepted',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'evt-release-freeze',
      title: 'Release Candidate Freeze',
      type: 'deadline',
      calendarId: 'deadlines',
      date: d(4),
      startMinutes: 0,
      endMinutes: 60,
      allDay: true,
      location: 'Engineering Calendar',
      meetingUrl: '',
      description: 'All feature branches must be merged and passing integration checks before 5:00 PM.',
      attendees: [],
      recurrence: 'none',
      reminderMinutes: 1440,
      myRsvp: 'accepted',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'evt-lunch',
      title: 'Lunch with David Park',
      type: 'event',
      calendarId: 'personal',
      date: d(2),
      startMinutes: 12 * 60 + 30,
      endMinutes: 13 * 60 + 30,
      allDay: false,
      location: 'Bistro Verde, 4th St',
      meetingUrl: '',
      description: 'Catch up on design hiring referrals and upcoming conference talks.',
      attendees: [{ id: 'a8', name: 'David Park', email: 'david.park@example.com', status: 'accepted' }],
      recurrence: 'none',
      reminderMinutes: 30,
      myRsvp: 'accepted',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'evt-strategy-review',
      title: 'Quarterly Business Review',
      type: 'meeting',
      calendarId: 'external',
      date: d(3),
      startMinutes: 15 * 60,
      endMinutes: 16 * 60 + 30,
      allDay: false,
      location: 'Boardroom East',
      meetingUrl: 'https://meet.google.com/qbr-team-2026',
      description: 'Present retention metrics, expansion pipeline, and customer feedback themes.',
      attendees: [
        { id: 'a9', name: 'Claire Bennett', email: 'claire@cadence.app', status: 'accepted' },
        { id: 'a10', name: 'Noah Tanaka', email: 'noah@cadence.app', status: 'maybe' },
      ],
      recurrence: 'none',
      reminderMinutes: 30,
      myRsvp: 'maybe',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'evt-weekly-retro',
      title: 'Team Retrospective & Demo',
      type: 'event',
      calendarId: 'work',
      date: d(5),
      startMinutes: 15 * 60 + 30,
      endMinutes: 16 * 60 + 30,
      allDay: false,
      location: 'Main Commons',
      meetingUrl: 'https://meet.google.com/retro-demo-all',
      description: 'Share shipped highlights from the week and agree on two process improvements.',
      attendees: [
        { id: 'a11', name: 'Elena Rostova', email: 'elena@cadence.app', status: 'accepted' },
        { id: 'a12', name: 'Marcus Chen', email: 'marcus@cadence.app', status: 'accepted' },
      ],
      recurrence: 'biweekly',
      reminderMinutes: 15,
      myRsvp: 'accepted',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'evt-dentist',
      title: 'Morning Run & Coffee',
      type: 'event',
      calendarId: 'personal',
      date: d(6),
      startMinutes: 8 * 60,
      endMinutes: 9 * 60 + 30,
      allDay: false,
      location: 'Waterfront Trail',
      meetingUrl: '',
      description: '5K loop along the pier followed by espresso at Harbor Roast.',
      attendees: [],
      recurrence: 'weekly',
      reminderMinutes: 30,
      myRsvp: 'accepted',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'evt-planning-overlap',
      title: 'Budget Alignment Check-in',
      type: 'meeting',
      calendarId: 'work',
      date: todayKey,
      startMinutes: 14 * 60 + 30,
      endMinutes: 15 * 60 + 15,
      allDay: false,
      location: 'Room 2A',
      meetingUrl: '',
      description: 'Confirm vendor renewal dates and Q1 cloud infrastructure forecast.',
      attendees: [{ id: 'a13', name: 'Owen Wright', email: 'owen@cadence.app', status: 'pending' }],
      recurrence: 'none',
      reminderMinutes: 15,
      myRsvp: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

export function loadEvents(): CalendarEvent[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createInitialEvents(new Date());
      saveEvents(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // Fallback cleanly if storage is unavailable
  }
  return createInitialEvents(new Date());
}

export function saveEvents(events: CalendarEvent[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function generateId(prefix = 'evt'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
