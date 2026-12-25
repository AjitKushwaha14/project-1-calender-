import React, { useMemo } from 'react';
import { Calendar, Copy, Download, ExternalLink, Pencil, Repeat, Trash2 } from 'lucide-react';
import { CalendarEvent, CalendarOccurrence, RsvpStatus } from '../types/calendar';
import { CATEGORY_MAP, EVENT_TYPE_LABELS } from '../data/calendars';
import {
  DAY_NAMES_SHORT,
  MONTH_NAMES_SHORT,
  formatDuration,
  formatTimeRange,
  fromDateKey,
  isSameDay,
  toDateKey,
} from '../utils/dateUtils';
import { getSafeExternalUrl } from '../utils/icsUtils';

interface AgendaViewProps {
  occurrences: CalendarOccurrence[];
  searchQuery: string;
  onCreateNew: () => void;
  onEditEvent: (event: CalendarEvent) => void;
  onDuplicateEvent: (event: CalendarEvent) => void;
  onDeleteEvent: (eventId: string) => void;
  onDownloadIcs: (event: CalendarEvent) => void;
  onChangeRsvp: (eventId: string, status: RsvpStatus) => void;
}

const RSVP_LABELS: Record<RsvpStatus, string> = {
  accepted: 'Going',
  maybe: 'Maybe',
  declined: 'Declined',
  pending: 'Pending',
};

export const AgendaView: React.FC<AgendaViewProps> = ({
  occurrences,
  searchQuery,
  onCreateNew,
  onEditEvent,
  onDuplicateEvent,
  onDeleteEvent,
  onDownloadIcs,
  onChangeRsvp,
}) => {
  const today = new Date();
  const todayKey = toDateKey(today);

  const grouped = useMemo(() => {
    const groups: Array<{ dateKey: string; items: CalendarOccurrence[] }> = [];
    const map = new Map<string, CalendarOccurrence[]>();
    for (const occ of occurrences) {
      let arr = map.get(occ.date);
      if (!arr) {
        arr = [];
        map.set(occ.date, arr);
        groups.push({ dateKey: occ.date, items: arr });
      }
      arr.push(occ);
    }
    return groups;
  }, [occurrences]);

  if (grouped.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-[#0d0f12] px-6 text-center">
        <div className="w-12 h-12 rounded-[4px] bg-[#14171d] border border-white/[0.08] flex items-center justify-center text-[#4e5666] mb-3">
          <Calendar className="w-5 h-5" />
        </div>
        <h3 className="font-display text-[17px] font-bold text-[#f1f3f7]">
          {searchQuery ? 'No matching events' : 'Your agenda is clear'}
        </h3>
        <p className="text-[13px] text-[#8b94a5] mt-1 max-w-sm">
          {searchQuery
            ? `No meetings or events matched "${searchQuery}". Try another keyword or clear your filters.`
            : 'Schedule a meeting or block focus time to see your upcoming timeline here.'}
        </p>
        {!searchQuery && (
          <button
            type="button"
            onClick={onCreateNew}
            className="mt-5 px-4 py-2 rounded-[4px] bg-[#ff5c00] hover:bg-[#ff701f] text-[#0d0f12] text-[12px] font-semibold uppercase tracking-[0.05em] transition-colors cursor-pointer"
          >
            Schedule event
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto cal-scroll bg-[#0d0f12]">
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 space-y-7">
        {grouped.map(({ dateKey, items }) => {
          const d = fromDateKey(dateKey);
          const isToday = isSameDay(d, today);
          const isPast = dateKey < todayKey;

          return (
            <section key={dateKey} className={isPast ? 'opacity-60' : ''}>
              <div className="flex items-baseline gap-3 pb-2.5 border-b border-white/[0.08]">
                <span
                  className={`font-display text-[18px] font-bold tracking-[-0.02em] tabular-nums ${
                    isToday ? 'text-[#ff5c00]' : 'text-[#f1f3f7]'
                  }`}
                >
                  {DAY_NAMES_SHORT[d.getDay()]}, {MONTH_NAMES_SHORT[d.getMonth()]} {d.getDate()}
                </span>
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#4e5666] tabular-nums">
                  {isToday ? 'Today · ' : ''}
                  {d.getFullYear()}
                </span>
              </div>

              <div className="divide-y divide-white/[0.04]">
                {items.map((occ) => {
                  const { event } = occ;
                  const cat = CATEGORY_MAP[event.calendarId];
                  const safeUrl = getSafeExternalUrl(event.meetingUrl);

                  return (
                    <div
                      key={occ.occurrenceId}
                      className="group py-3.5 px-3 -mx-3 rounded-[3px] hover:bg-[#14171d] transition-colors flex flex-col sm:flex-row sm:items-center gap-3"
                    >
                      {/* Time column */}
                      <div className="sm:w-[178px] shrink-0 flex items-center gap-2.5">
                        <span
                          className="w-2 h-2 rounded-[2px] shrink-0"
                          style={{ backgroundColor: cat.swatchHex }}
                        />
                        <div className="font-mono text-[11.5px] tabular-nums text-[#8b94a5]">
                          {formatTimeRange(event.startMinutes, event.endMinutes, event.allDay)}
                        </div>
                      </div>

                      {/* Event details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            onClick={() => onEditEvent(event)}
                            className={`text-[14px] font-medium text-[#f1f3f7] hover:text-[#ff5c00] truncate text-left cursor-pointer transition-colors ${
                              event.myRsvp === 'declined' ? 'line-through text-[#4e5666]' : ''
                            }`}
                          >
                            {event.title}
                          </button>
                          {event.recurrence !== 'none' && (
                            <Repeat
                              className="w-3.5 h-3.5 text-[#4e5666] shrink-0"
                              aria-label="Recurring"
                            />
                          )}
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[#8b94a5]">
                          <span>{cat.name}</span>
                          <span aria-hidden="true" className="text-[#4e5666]">
                            ·
                          </span>
                          <span>{EVENT_TYPE_LABELS[event.type]}</span>
                          {!event.allDay && (
                            <>
                              <span aria-hidden="true" className="text-[#4e5666]">
                                ·
                              </span>
                              <span className="font-mono text-[11px] tabular-nums">
                                {formatDuration(event.startMinutes, event.endMinutes, false)}
                              </span>
                            </>
                          )}
                          {event.location && (
                            <>
                              <span aria-hidden="true" className="text-[#4e5666]">
                                ·
                              </span>
                              <span className="truncate max-w-[200px]">{event.location}</span>
                            </>
                          )}
                          {event.attendees.length > 0 && (
                            <>
                              <span aria-hidden="true" className="text-[#4e5666]">
                                ·
                              </span>
                              <span className="font-mono text-[11px] tabular-nums">
                                {event.attendees.length}{' '}
                                {event.attendees.length === 1 ? 'attendee' : 'attendees'}
                              </span>
                            </>
                          )}
                          {event.type === 'meeting' && (
                            <>
                              <span aria-hidden="true" className="text-[#4e5666]">
                                ·
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const order: RsvpStatus[] = ['accepted', 'maybe', 'declined'];
                                  const idx = order.indexOf(event.myRsvp);
                                  const next = order[(idx + 1) % order.length];
                                  onChangeRsvp(event.id, next);
                                }}
                                className="font-mono text-[11px] uppercase tracking-[0.04em] font-medium text-[#f1f3f7] hover:text-[#ff5c00] cursor-pointer underline-offset-2 hover:underline"
                                title="Click to toggle RSVP status"
                              >
                                {RSVP_LABELS[event.myRsvp]}
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Inline actions */}
                      <div className="flex items-center gap-1 shrink-0 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                        {safeUrl && (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-7 px-2.5 flex items-center gap-1.5 rounded-[3px] border border-[#ff5c00]/40 bg-[#ff5c00]/10 font-mono text-[10.5px] uppercase tracking-[0.05em] font-medium text-[#ff5c00] hover:bg-[#ff5c00]/20 transition-colors"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Join</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onEditEvent(event)}
                          className="w-7 h-7 flex items-center justify-center rounded-[3px] text-[#8b94a5] hover:text-[#f1f3f7] hover:bg-white/[0.06] transition-colors cursor-pointer"
                          aria-label="Edit event"
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicateEvent(event)}
                          className="w-7 h-7 flex items-center justify-center rounded-[3px] text-[#8b94a5] hover:text-[#f1f3f7] hover:bg-white/[0.06] transition-colors cursor-pointer"
                          aria-label="Duplicate event"
                          title="Duplicate"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDownloadIcs(event)}
                          className="w-7 h-7 flex items-center justify-center rounded-[3px] text-[#8b94a5] hover:text-[#f1f3f7] hover:bg-white/[0.06] transition-colors cursor-pointer"
                          aria-label="Download .ics invite"
                          title="Download .ics"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEvent(event.id)}
                          className="w-7 h-7 flex items-center justify-center rounded-[3px] text-[#8b94a5] hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                          aria-label="Delete event"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
