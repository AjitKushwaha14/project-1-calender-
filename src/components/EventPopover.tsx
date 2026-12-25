import React, { useState } from 'react';
import {
  Bell,
  Check,
  Copy,
  Download,
  ExternalLink,
  MapPin,
  Pencil,
  Repeat,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { CalendarEvent, CalendarOccurrence, RsvpStatus } from '../types/calendar';
import {
  CATEGORY_MAP,
  EVENT_TYPE_LABELS,
  RECURRENCE_LABELS,
  REMINDER_OPTIONS,
} from '../data/calendars';
import { formatDuration, formatFullDate, formatTimeRange } from '../utils/dateUtils';
import { getSafeExternalUrl } from '../utils/icsUtils';

interface EventPopoverProps {
  occurrence: CalendarOccurrence | null;
  onClose: () => void;
  onEdit: (event: CalendarEvent) => void;
  onDuplicate: (event: CalendarEvent) => void;
  onDelete: (eventId: string) => void;
  onDownloadIcs: (event: CalendarEvent) => void;
  onChangeRsvp: (eventId: string, status: RsvpStatus) => void;
}

export const EventPopover: React.FC<EventPopoverProps> = ({
  occurrence,
  onClose,
  onEdit,
  onDuplicate,
  onDelete,
  onDownloadIcs,
  onChangeRsvp,
}) => {
  const [copied, setCopied] = useState(false);

  if (!occurrence) return null;
  const { event, date } = occurrence;
  const cat = CATEGORY_MAP[event.calendarId];
  const safeUrl = getSafeExternalUrl(event.meetingUrl);
  const reminderLabel = REMINDER_OPTIONS.find((r) => r.value === event.reminderMinutes)?.label;

  const handleCopyLink = async () => {
    if (!safeUrl) return;
    try {
      await navigator.clipboard.writeText(safeUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={event.title}
    >
      <div className="w-full max-w-[440px] bg-[#14171d] rounded-[6px] border border-white/[0.1] shadow-2xl overflow-hidden">
        {/* Top action bar */}
        <div className="px-4 py-2.5 flex items-center justify-end gap-0.5 border-b border-white/[0.08]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(event);
            }}
            className="w-8 h-8 flex items-center justify-center rounded-[3px] text-[#8b94a5] hover:text-[#f1f3f7] hover:bg-white/[0.06] transition-colors cursor-pointer"
            aria-label="Edit event"
            title="Edit"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              onDuplicate(event);
              onClose();
            }}
            className="w-8 h-8 flex items-center justify-center rounded-[3px] text-[#8b94a5] hover:text-[#f1f3f7] hover:bg-white/[0.06] transition-colors cursor-pointer"
            aria-label="Duplicate event"
            title="Duplicate"
          >
            <Copy className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onDownloadIcs(event)}
            className="w-8 h-8 flex items-center justify-center rounded-[3px] text-[#8b94a5] hover:text-[#f1f3f7] hover:bg-white/[0.06] transition-colors cursor-pointer"
            aria-label="Download .ics invite"
            title="Download .ics"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              onDelete(event.id);
              onClose();
            }}
            className="w-8 h-8 flex items-center justify-center rounded-[3px] text-[#8b94a5] hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
            aria-label="Delete event"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-[3px] text-[#8b94a5] hover:text-[#f1f3f7] hover:bg-white/[0.06] transition-colors cursor-pointer ml-1"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4">
          <div>
            <div className="flex items-start gap-2.5">
              <span
                className="w-2.5 h-2.5 rounded-[2px] shrink-0 mt-2"
                style={{ backgroundColor: cat.swatchHex }}
              />
              <div className="min-w-0">
                <h3 className="font-display text-[20px] font-bold tracking-[-0.02em] text-[#f1f3f7] leading-snug">
                  {event.title}
                </h3>
                <div className="mt-1 font-mono text-[11px] uppercase tracking-[0.06em] text-[#8b94a5]">
                  {cat.name} · {EVENT_TYPE_LABELS[event.type]}
                </div>
              </div>
            </div>

            <div className="mt-3.5 pl-5 space-y-1 font-mono text-[12px] text-[#f1f3f7] tabular-nums">
              <div>{formatFullDate(date)}</div>
              <div className="text-[#8b94a5]">
                {formatTimeRange(event.startMinutes, event.endMinutes, event.allDay)}
                {!event.allDay && (
                  <span> · {formatDuration(event.startMinutes, event.endMinutes, false)}</span>
                )}
              </div>
            </div>
          </div>

          {safeUrl && (
            <div className="flex items-center gap-2 pt-1">
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 h-9 px-3 rounded-[3px] bg-[#ff5c00] hover:bg-[#ff701f] text-[#0d0f12] text-[12px] font-semibold uppercase tracking-[0.05em] transition-colors flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Join meeting</span>
              </a>
              <button
                type="button"
                onClick={handleCopyLink}
                className="h-9 px-3 rounded-[3px] border border-white/[0.1] bg-[#0d0f12] font-mono text-[11px] uppercase tracking-[0.04em] text-[#f1f3f7] hover:bg-white/[0.06] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#8b94a5]" />
                )}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          )}

          <div className="space-y-2.5 text-[13px] text-[#8b94a5] pt-1">
            {event.recurrence !== 'none' && (
              <div className="flex items-center gap-2.5">
                <Repeat className="w-4 h-4 text-[#4e5666] shrink-0" />
                <span>
                  {RECURRENCE_LABELS[event.recurrence]}
                  {event.recurrenceEndDate ? ` until ${formatFullDate(event.recurrenceEndDate)}` : ''}
                </span>
              </div>
            )}

            {event.location && (
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-[#4e5666] shrink-0" />
                <span className="text-[#f1f3f7]">{event.location}</span>
              </div>
            )}

            {reminderLabel && event.reminderMinutes !== null && (
              <div className="flex items-center gap-2.5">
                <Bell className="w-4 h-4 text-[#4e5666] shrink-0" />
                <span>{reminderLabel}</span>
              </div>
            )}

            {event.attendees.length > 0 && (
              <div className="flex items-start gap-2.5">
                <Users className="w-4 h-4 text-[#4e5666] shrink-0 mt-0.5" />
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="text-[#f1f3f7] font-medium">
                    {event.attendees.length} {event.attendees.length === 1 ? 'guest' : 'guests'}
                  </div>
                  <div className="space-y-0.5">
                    {event.attendees.map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center justify-between gap-2 text-[12px]"
                      >
                        <span className="truncate text-[#8b94a5]">
                          {att.name}
                          {att.email ? (
                            <span className="text-[#4e5666] font-mono text-[11px]">
                              {' '}
                              · {att.email}
                            </span>
                          ) : null}
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#4e5666] shrink-0">
                          {att.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {event.description && (
              <div className="pt-2.5 border-t border-white/[0.08] text-[13px] text-[#8b94a5] leading-relaxed whitespace-pre-wrap">
                {event.description}
              </div>
            )}
          </div>
        </div>

        {/* RSVP bar for meetings */}
        {event.type === 'meeting' && (
          <div className="px-6 py-3 border-t border-white/[0.08] bg-[#0d0f12]/60 flex items-center justify-between gap-3">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8b94a5]">
              Going?
            </span>
            <div className="inline-flex items-center p-[2px] bg-[#0d0f12] border border-white/[0.08] rounded-[4px]">
              {(['accepted', 'maybe', 'declined'] as RsvpStatus[]).map((status) => {
                const label = status === 'accepted' ? 'Yes' : status === 'maybe' ? 'Maybe' : 'No';
                const active = event.myRsvp === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => onChangeRsvp(event.id, status)}
                    className={`px-3 py-1 rounded-[2px] font-mono text-[10.5px] uppercase tracking-[0.06em] transition-colors cursor-pointer ${
                      active
                        ? 'bg-white/[0.08] text-[#ff5c00] font-semibold'
                        : 'text-[#8b94a5] hover:text-[#f1f3f7]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
