import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Clock,
  Copy,
  Download,
  Link2,
  MapPin,
  Plus,
  Repeat,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  Attendee,
  CalendarEvent,
  CalendarId,
  EventDraft,
  EventType,
  RecurrenceFrequency,
  ReminderMinutes,
} from '../types/calendar';
import {
  CALENDAR_CATEGORIES,
  EVENT_TYPE_LABELS,
  RECURRENCE_LABELS,
  REMINDER_OPTIONS,
  generateId,
} from '../data/calendars';
import {
  findConflictingOccurrences,
  formatMinutesLabel,
  minutesToTimeInput,
  timeInputToMinutes,
} from '../utils/dateUtils';

interface EventModalProps {
  isOpen: boolean;
  initialDraft: EventDraft;
  existingEvents: CalendarEvent[];
  onClose: () => void;
  onSave: (draft: EventDraft) => void;
  onDelete?: (eventId: string) => void;
  onDuplicate?: (draft: EventDraft) => void;
  onDownloadIcs?: (draft: EventDraft) => void;
}

const DURATION_PRESETS = [
  { label: '15m', minutes: 15 },
  { label: '30m', minutes: 30 },
  { label: '45m', minutes: 45 },
  { label: '1h', minutes: 60 },
  { label: '1.5h', minutes: 90 },
  { label: '2h', minutes: 120 },
];

export const EventModal: React.FC<EventModalProps> = ({
  isOpen,
  initialDraft,
  existingEvents,
  onClose,
  onSave,
  onDelete,
  onDuplicate,
  onDownloadIcs,
}) => {
  const [draft, setDraft] = useState<EventDraft>(initialDraft);
  const [attendeeInput, setAttendeeInput] = useState('');
  const [titleError, setTitleError] = useState<string | null>(null);
  const [timeError, setTimeError] = useState<string | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft(initialDraft);
      setAttendeeInput('');
      setTitleError(null);
      setTimeError(null);
      window.setTimeout(() => titleInputRef.current?.focus(), 40);
    }
  }, [isOpen, initialDraft]);

  const conflicts = useMemo(() => {
    if (!isOpen || draft.allDay || draft.endMinutes <= draft.startMinutes) return [];
    return findConflictingOccurrences(existingEvents, {
      id: draft.id,
      date: draft.date,
      startMinutes: draft.startMinutes,
      endMinutes: draft.endMinutes,
      allDay: draft.allDay,
    });
  }, [
    isOpen,
    existingEvents,
    draft.id,
    draft.date,
    draft.startMinutes,
    draft.endMinutes,
    draft.allDay,
  ]);

  if (!isOpen) return null;

  const isEditing = Boolean(draft.id);
  const currentDuration = draft.endMinutes - draft.startMinutes;

  const handleAddAttendee = () => {
    const raw = attendeeInput.trim();
    if (!raw) return;
    const isEmail = raw.includes('@');
    const derivedName = isEmail
      ? raw
          .split('@')[0]
          .replace(/[._-]+/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase())
      : raw;
    const email = isEmail ? raw.toLowerCase() : '';

    const duplicate = draft.attendees.some(
      (a) => (email && a.email === email) || a.name.toLowerCase() === derivedName.toLowerCase(),
    );
    if (duplicate) {
      setAttendeeInput('');
      return;
    }

    const nextAttendee: Attendee = {
      id: generateId('att'),
      name: derivedName,
      email,
      status: 'pending',
    };

    setDraft((prev) => ({
      ...prev,
      type: prev.attendees.length === 0 && prev.type === 'event' ? 'meeting' : prev.type,
      attendees: [...prev.attendees, nextAttendee],
    }));
    setAttendeeInput('');
  };

  const handleRemoveAttendee = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      attendees: prev.attendees.filter((a) => a.id !== id),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = draft.title.trim();
    if (!trimmedTitle) {
      setTitleError('Enter a title for this meeting or event.');
      titleInputRef.current?.focus();
      return;
    }
    if (!draft.allDay && draft.endMinutes <= draft.startMinutes) {
      setTimeError('End time must be after start time.');
      return;
    }
    onSave({ ...draft, title: trimmedTitle });
  };

  const inputClass =
    'w-full h-9 px-2.5 rounded-[3px] border border-white/[0.1] bg-[#0d0f12] text-[13px] text-[#f1f3f7] placeholder:text-[#4e5666] outline-none focus:border-[#ff5c00] transition-colors';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
    >
      <div className="w-full max-w-[580px] max-h-[90vh] flex flex-col bg-[#14171d] rounded-[6px] border border-white/[0.1] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-white/[0.08] shrink-0">
          <h2
            id="event-modal-title"
            className="font-display text-[17px] font-bold tracking-[-0.02em] text-[#f1f3f7]"
          >
            {isEditing ? 'Edit event' : 'Schedule new event'}
          </h2>
          <div className="flex items-center gap-1">
            {isEditing && onDuplicate && (
              <button
                type="button"
                onClick={() => onDuplicate(draft)}
                className="w-8 h-8 flex items-center justify-center rounded-[3px] text-[#8b94a5] hover:text-[#f1f3f7] hover:bg-white/[0.06] transition-colors cursor-pointer"
                title="Duplicate event"
                aria-label="Duplicate event"
              >
                <Copy className="w-4 h-4" />
              </button>
            )}
            {isEditing && onDownloadIcs && (
              <button
                type="button"
                onClick={() => onDownloadIcs(draft)}
                className="w-8 h-8 flex items-center justify-center rounded-[3px] text-[#8b94a5] hover:text-[#f1f3f7] hover:bg-white/[0.06] transition-colors cursor-pointer"
                title="Download .ics invite"
                aria-label="Download .ics invite"
              >
                <Download className="w-4 h-4" />
              </button>
            )}
            {isEditing && onDelete && draft.id && (
              <button
                type="button"
                onClick={() => onDelete(draft.id!)}
                className="w-8 h-8 flex items-center justify-center rounded-[3px] text-[#8b94a5] hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                title="Delete event"
                aria-label="Delete event"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-[3px] text-[#8b94a5] hover:text-[#f1f3f7] hover:bg-white/[0.06] transition-colors cursor-pointer ml-1"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto cal-scroll px-6 py-5 space-y-5">
          {/* Title */}
          <div>
            <input
              ref={titleInputRef}
              type="text"
              value={draft.title}
              onChange={(e) => {
                setDraft((prev) => ({ ...prev, title: e.target.value }));
                if (titleError) setTitleError(null);
              }}
              placeholder="Add title (e.g., Q1 Design Sync, Client Demo)"
              className="w-full font-display text-[20px] font-bold tracking-[-0.02em] text-[#f1f3f7] placeholder:text-[#4e5666] border-b border-white/[0.1] focus:border-[#ff5c00] pb-2 outline-none bg-transparent transition-colors"
              maxLength={120}
            />
            {titleError && <p className="mt-1.5 text-[12px] text-red-400">{titleError}</p>}
          </div>

          {/* Type segmented control + Calendar selector */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
            <div className="inline-flex items-center p-[2px] bg-[#0d0f12] border border-white/[0.08] rounded-[4px] self-start">
              {(['meeting', 'event', 'focus', 'deadline'] as EventType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, type }))}
                  className={`px-2.5 py-1 rounded-[2px] font-mono text-[10.5px] uppercase tracking-[0.05em] transition-colors whitespace-nowrap cursor-pointer ${
                    draft.type === type
                      ? 'bg-white/[0.08] text-[#ff5c00] font-semibold'
                      : 'text-[#8b94a5] hover:text-[#f1f3f7]'
                  }`}
                >
                  {EVENT_TYPE_LABELS[type]}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="event-calendar" className="sr-only">
                Calendar
              </label>
              <select
                id="event-calendar"
                value={draft.calendarId}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, calendarId: e.target.value as CalendarId }))
                }
                className="h-9 px-3 rounded-[3px] border border-white/[0.1] bg-[#0d0f12] text-[12.5px] font-medium text-[#f1f3f7] outline-none focus:border-[#ff5c00] cursor-pointer"
              >
                {CALENDAR_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Date & Time section */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#4e5666]">
              <Clock className="w-3.5 h-3.5" />
              <span>Date & time</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="event-date" className="block font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8b94a5] mb-1">
                  Date
                </label>
                <input
                  id="event-date"
                  type="date"
                  value={draft.date}
                  onChange={(e) => {
                    if (e.target.value) setDraft((prev) => ({ ...prev, date: e.target.value }));
                  }}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>

              {!draft.allDay && (
                <>
                  <div>
                    <label htmlFor="event-start" className="block font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8b94a5] mb-1">
                      Start
                    </label>
                    <input
                      id="event-start"
                      type="time"
                      value={minutesToTimeInput(draft.startMinutes)}
                      onChange={(e) => {
                        const nextStart = timeInputToMinutes(e.target.value);
                        const dur = Math.max(15, draft.endMinutes - draft.startMinutes);
                        setDraft((prev) => ({
                          ...prev,
                          startMinutes: nextStart,
                          endMinutes: Math.min(1440, nextStart + dur),
                        }));
                        setTimeError(null);
                      }}
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label htmlFor="event-end" className="block font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8b94a5] mb-1">
                      End
                    </label>
                    <input
                      id="event-end"
                      type="time"
                      value={minutesToTimeInput(Math.min(1439, draft.endMinutes))}
                      onChange={(e) => {
                        const nextEnd = timeInputToMinutes(e.target.value);
                        setDraft((prev) => ({ ...prev, endMinutes: nextEnd }));
                        setTimeError(null);
                      }}
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </div>
                </>
              )}
            </div>

            {timeError && <p className="text-[12px] text-red-400">{timeError}</p>}

            {/* All-day + Duration quick picks */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <label className="inline-flex items-center gap-2 text-[12.5px] text-[#8b94a5] hover:text-[#f1f3f7] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={draft.allDay}
                  onChange={(e) => setDraft((prev) => ({ ...prev, allDay: e.target.checked }))}
                  className="w-4 h-4 rounded-[2px] border-white/20 bg-[#0d0f12] accent-[#ff5c00]"
                />
                <span>All-day event</span>
              </label>

              {!draft.allDay && (
                <div className="flex items-center gap-1">
                  {DURATION_PRESETS.map((preset) => {
                    const active = currentDuration === preset.minutes;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setDraft((prev) => ({
                            ...prev,
                            endMinutes: Math.min(1440, prev.startMinutes + preset.minutes),
                          }));
                          setTimeError(null);
                        }}
                        className={`px-2 py-1 rounded-[2px] font-mono text-[11px] tabular-nums transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#ff5c00]/15 text-[#ff5c00] border border-[#ff5c00] font-semibold'
                            : 'text-[#8b94a5] hover:bg-white/[0.06] border border-transparent'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Live overlap conflict warning */}
            {conflicts.length > 0 && (
              <div className="flex items-start gap-2.5 px-3 py-2.5 rounded-[3px] bg-amber-500/10 border border-amber-500/30 text-amber-200">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="text-[12px] leading-relaxed">
                  <span className="font-semibold text-amber-300">Schedule conflict:</span> Overlaps with{' '}
                  {conflicts
                    .slice(0, 2)
                    .map(
                      (c) =>
                        `"${c.event.title}" (${formatMinutesLabel(c.event.startMinutes, true)}–${formatMinutesLabel(c.event.endMinutes, true)})`,
                    )
                    .join(', ')}
                  {conflicts.length > 2 ? ` and ${conflicts.length - 2} more` : ''}.
                </div>
              </div>
            )}
          </div>

          {/* Recurrence & Reminder */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label
                htmlFor="event-recurrence"
                className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8b94a5] mb-1"
              >
                <Repeat className="w-3.5 h-3.5 text-[#4e5666]" />
                <span>Repeat</span>
              </label>
              <select
                id="event-recurrence"
                value={draft.recurrence}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    recurrence: e.target.value as RecurrenceFrequency,
                  }))
                }
                className={`${inputClass} cursor-pointer`}
              >
                {(Object.keys(RECURRENCE_LABELS) as RecurrenceFrequency[]).map((key) => (
                  <option key={key} value={key}>
                    {RECURRENCE_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="event-reminder"
                className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8b94a5] mb-1"
              >
                <Bell className="w-3.5 h-3.5 text-[#4e5666]" />
                <span>Reminder</span>
              </label>
              <select
                id="event-reminder"
                value={draft.reminderMinutes === null ? 'none' : String(draft.reminderMinutes)}
                onChange={(e) => {
                  const val = e.target.value;
                  setDraft((prev) => ({
                    ...prev,
                    reminderMinutes: val === 'none' ? null : (Number(val) as ReminderMinutes),
                  }));
                }}
                className={`${inputClass} cursor-pointer`}
              >
                {REMINDER_OPTIONS.map((opt) => (
                  <option
                    key={opt.value === null ? 'none' : opt.value}
                    value={opt.value === null ? 'none' : String(opt.value)}
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {draft.recurrence !== 'none' && (
            <div>
              <label
                htmlFor="event-recurrence-end"
                className="block font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8b94a5] mb-1"
              >
                Ends on (optional)
              </label>
              <input
                id="event-recurrence-end"
                type="date"
                value={draft.recurrenceEndDate || ''}
                min={draft.date}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    recurrenceEndDate: e.target.value || undefined,
                  }))
                }
                className={`${inputClass} sm:w-52 font-mono tabular-nums`}
              />
            </div>
          )}

          {/* Attendees */}
          <div className="space-y-2 pt-1">
            <label
              htmlFor="event-attendee-input"
              className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8b94a5]"
            >
              <Users className="w-3.5 h-3.5 text-[#4e5666]" />
              <span>Attendees</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                id="event-attendee-input"
                type="text"
                value={attendeeInput}
                onChange={(e) => setAttendeeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddAttendee();
                  }
                }}
                placeholder="Add guest name or email and press Enter"
                className={`${inputClass} flex-1`}
              />
              <button
                type="button"
                onClick={handleAddAttendee}
                className="h-9 px-3 rounded-[3px] border border-white/[0.1] bg-white/[0.04] font-mono text-[11px] uppercase tracking-[0.05em] text-[#f1f3f7] hover:bg-white/[0.09] flex items-center gap-1 transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
            {draft.attendees.length > 0 && (
              <div className="divide-y divide-white/[0.05] border border-white/[0.08] rounded-[3px] bg-[#0d0f12] px-3">
                {draft.attendees.map((att) => (
                  <div key={att.id} className="py-2 flex items-center justify-between gap-2 text-[12.5px]">
                    <div className="min-w-0">
                      <span className="font-medium text-[#f1f3f7]">{att.name}</span>
                      {att.email && (
                        <span className="text-[#4e5666] ml-2 font-mono text-[11px] truncate">
                          {att.email}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveAttendee(att.id)}
                      className="p-1 rounded-[2px] text-[#4e5666] hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
                      aria-label={`Remove ${att.name}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Location & Meeting URL */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label
                htmlFor="event-location"
                className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8b94a5] mb-1"
              >
                <MapPin className="w-3.5 h-3.5 text-[#4e5666]" />
                <span>Location</span>
              </label>
              <input
                id="event-location"
                type="text"
                value={draft.location}
                onChange={(e) => setDraft((prev) => ({ ...prev, location: e.target.value }))}
                placeholder="Room, cafe, or address"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="event-url"
                className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8b94a5] mb-1"
              >
                <Link2 className="w-3.5 h-3.5 text-[#4e5666]" />
                <span>Video call link</span>
              </label>
              <input
                id="event-url"
                type="text"
                value={draft.meetingUrl}
                onChange={(e) => setDraft((prev) => ({ ...prev, meetingUrl: e.target.value }))}
                placeholder="https://meet.google.com/..."
                className={inputClass}
              />
            </div>
          </div>

          {/* Description / Notes */}
          <div className="pt-1">
            <label
              htmlFor="event-description"
              className="block font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8b94a5] mb-1"
            >
              Notes & agenda
            </label>
            <textarea
              id="event-description"
              rows={3}
              value={draft.description}
              onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Add meeting agenda, prep links, or talking points..."
              className="w-full px-3 py-2 rounded-[3px] border border-white/[0.1] bg-[#0d0f12] text-[13px] text-[#f1f3f7] placeholder:text-[#4e5666] outline-none focus:border-[#ff5c00] resize-y"
            />
          </div>
        </form>

        {/* Footer actions */}
        <div className="px-6 py-3.5 border-t border-white/[0.08] bg-[#0d0f12]/60 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-[3px] border border-white/[0.1] bg-transparent font-mono text-[11.5px] uppercase tracking-[0.05em] text-[#8b94a5] hover:text-[#f1f3f7] hover:bg-white/[0.05] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="h-9 px-5 rounded-[3px] bg-[#ff5c00] hover:bg-[#ff701f] active:bg-[#e55200] text-[#0d0f12] text-[12px] font-semibold uppercase tracking-[0.05em] transition-colors cursor-pointer"
          >
            {isEditing ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </div>
    </div>
  );
};
