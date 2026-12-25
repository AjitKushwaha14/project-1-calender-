import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, MapPin, Repeat, Users } from 'lucide-react';
import { CalendarOccurrence } from '../types/calendar';
import { CATEGORY_MAP } from '../data/calendars';
import {
  DAY_NAMES_SHORT,
  computeFreeSlots,
  formatDuration,
  formatMinutesLabel,
  getWeekDays,
  isSameDay,
  layoutDayOccurrences,
  toDateKey,
} from '../utils/dateUtils';

interface TimeGridViewProps {
  mode: 'week' | 'day';
  anchorDate: Date;
  occurrences: CalendarOccurrence[];
  onCreateAtSlot: (dateKey: string, startMinutes: number, endMinutes: number) => void;
  onSelectOccurrence: (occ: CalendarOccurrence, anchorEl?: HTMLElement | null) => void;
  onMoveEventTime: (eventId: string, newDateKey: string, newStartMinutes: number) => void;
  onResizeEventDuration: (eventId: string, newEndMinutes: number) => void;
}

const HOUR_HEIGHT = 60;
const START_HOUR = 0;
const END_HOUR = 24;
const TOTAL_HOURS = END_HOUR - START_HOUR;
const HOURS = Array.from({ length: TOTAL_HOURS }, (_, i) => START_HOUR + i);
const SNAP_MINUTES = 15;

function snapTo(minutes: number, step = SNAP_MINUTES): number {
  return Math.round(minutes / step) * step;
}

function clampMinutes(minutes: number, min = 0, max = 1440): number {
  return Math.max(min, Math.min(max, minutes));
}

export const TimeGridView: React.FC<TimeGridViewProps> = ({
  mode,
  anchorDate,
  occurrences,
  onCreateAtSlot,
  onSelectOccurrence,
  onMoveEventTime,
  onResizeEventDuration,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());
  const [dragHover, setDragHover] = useState<{ dateKey: string; startMinutes: number } | null>(null);

  const [creating, setCreating] = useState<{
    dateKey: string;
    originMinutes: number;
    currentMinutes: number;
  } | null>(null);

  const [resizing, setResizing] = useState<{
    eventId: string;
    dateKey: string;
    startMinutes: number;
    currentEndMinutes: number;
    initialY: number;
    initialEnd: number;
  } | null>(null);

  const days = useMemo(
    () => (mode === 'week' ? getWeekDays(anchorDate) : [anchorDate]),
    [mode, anchorDate],
  );

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 7.5 * HOUR_HEIGHT;
    }
  }, [mode]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!resizing) return;

    const handleMove = (e: PointerEvent) => {
      const deltaY = e.clientY - resizing.initialY;
      const deltaMinutes = snapTo(deltaY);
      const nextEnd = clampMinutes(
        resizing.initialEnd + deltaMinutes,
        resizing.startMinutes + 15,
        1440,
      );
      setResizing((prev) => (prev ? { ...prev, currentEndMinutes: nextEnd } : null));
    };

    const handleUp = () => {
      if (resizing.currentEndMinutes !== resizing.initialEnd) {
        onResizeEventDuration(resizing.eventId, resizing.currentEndMinutes);
      }
      setResizing(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [resizing, onResizeEventDuration]);

  useEffect(() => {
    if (!creating) return;

    const handleUp = () => {
      const minM = Math.min(creating.originMinutes, creating.currentMinutes);
      const maxM = Math.max(creating.originMinutes, creating.currentMinutes);
      const startMinutes = clampMinutes(minM, 0, 1425);
      const endMinutes = clampMinutes(
        maxM - minM < 15 ? startMinutes + 45 : maxM,
        startMinutes + 15,
        1440,
      );
      onCreateAtSlot(creating.dateKey, startMinutes, endMinutes);
      setCreating(null);
    };

    window.addEventListener('pointerup', handleUp);
    return () => window.removeEventListener('pointerup', handleUp);
  }, [creating, onCreateAtSlot]);

  const occurrencesByDate = useMemo(() => {
    const map = new Map<string, CalendarOccurrence[]>();
    for (const occ of occurrences) {
      const list = map.get(occ.date) || [];
      list.push(occ);
      map.set(occ.date, list);
    }
    return map;
  }, [occurrences]);

  const today = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const dayKeyForRail = toDateKey(anchorDate);
  const dayRailOccurrences = occurrencesByDate.get(dayKeyForRail) || [];
  const totalScheduledMinutes = dayRailOccurrences.reduce(
    (sum, o) => sum + (o.event.allDay ? 0 : Math.max(0, o.event.endMinutes - o.event.startMinutes)),
    0,
  );
  const freeSlots = useMemo(() => computeFreeSlots(dayRailOccurrences), [dayRailOccurrences]);

  const hasAllDay = days.some((d) =>
    (occurrencesByDate.get(toDateKey(d)) || []).some((o) => o.event.allDay),
  );

  return (
    <div className="flex h-full min-h-0 bg-[#0d0f12]">
      {/* Main Time Grid */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <div className="flex-1 flex flex-col min-h-0 overflow-x-auto">
          <div
            className={
              mode === 'week'
                ? 'min-w-[740px] flex-1 flex flex-col min-h-0'
                : 'flex-1 flex flex-col min-h-0'
            }
          >
            {/* Sticky Day Headers */}
            <div className="flex border-b border-white/[0.08] shrink-0 bg-white/[0.015]">
              <div className="w-[62px] shrink-0 border-r border-white/[0.08]" />
              <div className={`flex-1 grid ${mode === 'week' ? 'grid-cols-7' : 'grid-cols-1'}`}>
                {days.map((day, idx) => {
                  const key = toDateKey(day);
                  const isToday = isSameDay(day, today);
                  return (
                    <div
                      key={key}
                      className={`px-3 py-2.5 flex items-center gap-2 ${
                        idx < days.length - 1 ? 'border-r border-white/[0.08]' : ''
                      } ${
                        mode === 'day' ? 'justify-between' : 'flex-col justify-center gap-1'
                      } ${isToday ? 'bg-[#ff5c00]/[0.03]' : ''}`}
                    >
                      <div
                        className={`flex items-center ${
                          mode === 'day' ? 'gap-2.5' : 'flex-col gap-1'
                        }`}
                      >
                        <span
                          className={`font-mono text-[10.5px] uppercase tracking-[0.12em] ${
                            isToday ? 'text-[#ff5c00]' : 'text-[#4e5666]'
                          }`}
                        >
                          {DAY_NAMES_SHORT[day.getDay()]}
                        </span>
                        <span
                          className={`inline-flex items-center justify-center w-8 h-8 rounded-[3px] font-mono text-[15px] font-semibold tabular-nums ${
                            isToday
                              ? 'bg-[#ff5c00]/15 border border-[#ff5c00] text-[#ff5c00]'
                              : 'text-[#f1f3f7]'
                          }`}
                        >
                          {day.getDate()}
                        </span>
                      </div>
                      {mode === 'day' && (
                        <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#8b94a5] tabular-nums">
                          {dayRailOccurrences.length}{' '}
                          {dayRailOccurrences.length === 1 ? 'item' : 'items'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* All-day row */}
            {hasAllDay && (
              <div className="flex border-b border-white/[0.08] bg-[#14171d]/60 shrink-0">
                <div className="w-[62px] shrink-0 px-2 py-2 flex items-center justify-end font-mono text-[10px] uppercase tracking-[0.06em] text-[#4e5666] border-r border-white/[0.08]">
                  All day
                </div>
                <div className={`flex-1 grid ${mode === 'week' ? 'grid-cols-7' : 'grid-cols-1'}`}>
                  {days.map((day, idx) => {
                    const key = toDateKey(day);
                    const allDayItems = (occurrencesByDate.get(key) || []).filter(
                      (o) => o.event.allDay,
                    );
                    return (
                      <div
                        key={key}
                        className={`p-1 space-y-1 min-w-0 ${
                          idx < days.length - 1 ? 'border-r border-white/[0.04]' : ''
                        }`}
                      >
                        {allDayItems.map((occ) => {
                          const cat = CATEGORY_MAP[occ.event.calendarId];
                          return (
                            <button
                              key={occ.occurrenceId}
                              type="button"
                              onClick={(e) => onSelectOccurrence(occ, e.currentTarget)}
                              className={`w-full flex items-center gap-1.5 px-2 py-1 rounded-[2px] border text-[11px] font-medium text-left truncate cursor-pointer ${cat.bgClass} ${cat.bgHoverClass} ${cat.borderClass} ${cat.textClass}`}
                            >
                              <span className="truncate">{occ.event.title}</span>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Scrollable hourly grid */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto cal-scroll relative">
              <div className="flex relative" style={{ height: TOTAL_HOURS * HOUR_HEIGHT }}>
                {/* Hour labels column */}
                <div className="w-[62px] shrink-0 border-r border-white/[0.08] relative select-none bg-[#0d0f12]">
                  {HOURS.map((hour) => (
                    <div
                      key={hour}
                      className="absolute right-2.5 font-mono text-[10.5px] tabular-nums text-[#4e5666]"
                      style={{ top: hour * HOUR_HEIGHT - 7 }}
                    >
                      {hour === 0 ? '' : formatMinutesLabel(hour * 60, true)}
                    </div>
                  ))}
                </div>

                {/* Day columns */}
                <div
                  className={`flex-1 grid ${mode === 'week' ? 'grid-cols-7' : 'grid-cols-1'} relative`}
                >
                  {days.map((day, idx) => {
                    const dateKey = toDateKey(day);
                    const isToday = isSameDay(day, today);
                    const dayItems = occurrencesByDate.get(dateKey) || [];
                    const positioned = layoutDayOccurrences(dayItems);

                    const showCreating = creating && creating.dateKey === dateKey;
                    const createTop = showCreating
                      ? Math.min(creating.originMinutes, creating.currentMinutes)
                      : 0;
                    const createHeight = showCreating
                      ? Math.max(30, Math.abs(creating.currentMinutes - creating.originMinutes))
                      : 0;

                    return (
                      <div
                        key={dateKey}
                        className={`relative select-none ${
                          idx < days.length - 1 ? 'border-r border-white/[0.04]' : ''
                        } ${isToday ? 'bg-[#ff5c00]/[0.015]' : ''}`}
                        onPointerDown={(e) => {
                          if (e.button !== 0) return;
                          const rect = e.currentTarget.getBoundingClientRect();
                          const relY = clampMinutes(e.clientY - rect.top, 0, 1425);
                          const snapped = snapTo(relY);
                          setCreating({
                            dateKey,
                            originMinutes: snapped,
                            currentMinutes: snapped + 45,
                          });
                        }}
                        onPointerMove={(e) => {
                          if (!creating || creating.dateKey !== dateKey) return;
                          const rect = e.currentTarget.getBoundingClientRect();
                          const relY = clampMinutes(e.clientY - rect.top, 0, 1440);
                          setCreating((prev) =>
                            prev ? { ...prev, currentMinutes: snapTo(relY) } : null,
                          );
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                          const rect = e.currentTarget.getBoundingClientRect();
                          const relY = clampMinutes(e.clientY - rect.top, 0, 1425);
                          const snapped = snapTo(relY);
                          if (
                            !dragHover ||
                            dragHover.dateKey !== dateKey ||
                            dragHover.startMinutes !== snapped
                          ) {
                            setDragHover({ dateKey, startMinutes: snapped });
                          }
                        }}
                        onDragLeave={() => {
                          if (dragHover?.dateKey === dateKey) setDragHover(null);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          const rect = e.currentTarget.getBoundingClientRect();
                          const relY = clampMinutes(e.clientY - rect.top, 0, 1425);
                          const snapped = snapTo(relY);
                          setDragHover(null);
                          const eventId = e.dataTransfer.getData('text/cadence-event-id');
                          if (eventId) {
                            onMoveEventTime(eventId, dateKey, snapped);
                          }
                        }}
                      >
                        {/* Horizontal hour & half-hour hairlines */}
                        {HOURS.map((hour) => (
                          <div
                            key={hour}
                            className="absolute left-0 right-0 border-t border-white/[0.05] pointer-events-none"
                            style={{ top: hour * HOUR_HEIGHT, height: HOUR_HEIGHT }}
                          >
                            <div
                              className="w-full border-t border-dashed border-white/[0.025]"
                              style={{ marginTop: HOUR_HEIGHT / 2 }}
                            />
                          </div>
                        ))}

                        {/* Drag drop ghost guide */}
                        {dragHover && dragHover.dateKey === dateKey && (
                          <div
                            className="absolute left-1 right-1 rounded-[2px] border border-dashed border-[#ff5c00]/70 bg-[#ff5c00]/10 pointer-events-none z-10 px-2 py-0.5 font-mono text-[10px] tabular-nums text-[#ff5c00]"
                            style={{ top: dragHover.startMinutes, height: 45 }}
                          >
                            {formatMinutesLabel(dragHover.startMinutes)}
                          </div>
                        )}

                        {/* Drag-to-create preview */}
                        {showCreating && (
                          <div
                            className="absolute left-1 right-1 rounded-[2px] border border-[#ff5c00] bg-[#ff5c00]/15 pointer-events-none z-20 px-2 py-1"
                            style={{ top: createTop, height: createHeight }}
                          >
                            <div className="text-[11px] font-semibold text-[#f1f3f7]">
                              New event
                            </div>
                            <div className="font-mono text-[10px] tabular-nums text-[#ff5c00]">
                              {formatMinutesLabel(createTop)} –{' '}
                              {formatMinutesLabel(clampMinutes(createTop + createHeight))}
                            </div>
                          </div>
                        )}

                        {/* Live current time line */}
                        {isToday && (
                          <div
                            className="absolute left-0 right-0 z-20 pointer-events-none flex items-center"
                            style={{ top: nowMinutes }}
                          >
                            <span className="w-2 h-2 -ml-1 rounded-full bg-[#ff5c00] shrink-0" />
                            <div className="flex-1 h-[1.5px] bg-[#ff5c00]" />
                          </div>
                        )}

                        {/* Timed event blocks */}
                        {positioned.map(({ occurrence, column, totalColumns }) => {
                          const { event } = occurrence;
                          const cat = CATEGORY_MAP[event.calendarId];
                          const isBeingResized =
                            resizing?.eventId === event.id && resizing.dateKey === occurrence.date;
                          const displayEnd = isBeingResized
                            ? resizing.currentEndMinutes
                            : event.endMinutes;
                          const duration = Math.max(15, displayEnd - event.startMinutes);
                          const widthPct = 100 / totalColumns;
                          const leftPct = column * widthPct;
                          const isCompact = duration < 45;
                          const isDeclined = event.myRsvp === 'declined';

                          return (
                            <div
                              key={occurrence.occurrenceId}
                              draggable={!isBeingResized}
                              onDragStart={(e) => {
                                e.stopPropagation();
                                e.dataTransfer.setData('text/cadence-event-id', event.id);
                                e.dataTransfer.effectAllowed = 'move';
                              }}
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectOccurrence(occurrence, e.currentTarget);
                              }}
                              style={{
                                top: event.startMinutes + 1,
                                height: Math.max(22, duration - 2),
                                left: `calc(${leftPct}% + 3px)`,
                                width: `calc(${widthPct}% - 6px)`,
                              }}
                              className={`group absolute z-10 rounded-[2px] border px-2 py-1 overflow-hidden cursor-pointer transition-colors ${cat.bgClass} ${cat.bgHoverClass} ${cat.borderClass} ${cat.textClass} ${
                                isDeclined ? 'opacity-45 line-through' : ''
                              }`}
                            >
                              <div className="flex items-start justify-between gap-1 min-w-0">
                                <span className="text-[11.5px] font-semibold leading-tight truncate">
                                  {event.title}
                                </span>
                                {event.recurrence !== 'none' && !isCompact && (
                                  <Repeat className="w-3 h-3 opacity-60 shrink-0 mt-0.5" />
                                )}
                              </div>

                              {!isCompact ? (
                                <div className="mt-0.5 font-mono text-[10px] tabular-nums opacity-80 truncate">
                                  {formatMinutesLabel(event.startMinutes)} –{' '}
                                  {formatMinutesLabel(displayEnd)}
                                </div>
                              ) : (
                                <div className="sr-only">
                                  {formatMinutesLabel(event.startMinutes)} –{' '}
                                  {formatMinutesLabel(displayEnd)}
                                </div>
                              )}

                              {duration >= 75 && event.location && (
                                <div className="mt-1 flex items-center gap-1 text-[10.5px] opacity-75 truncate">
                                  <MapPin className="w-3 h-3 shrink-0" />
                                  <span className="truncate">{event.location}</span>
                                </div>
                              )}

                              {/* Bottom resize handle */}
                              <div
                                onPointerDown={(e) => {
                                  e.stopPropagation();
                                  e.preventDefault();
                                  setResizing({
                                    eventId: event.id,
                                    dateKey: occurrence.date,
                                    startMinutes: event.startMinutes,
                                    currentEndMinutes: event.endMinutes,
                                    initialY: e.clientY,
                                    initialEnd: event.endMinutes,
                                  });
                                }}
                                onClick={(e) => e.stopPropagation()}
                                className="absolute bottom-0 left-0 right-0 h-2 cursor-ns-resize opacity-0 group-hover:opacity-100 flex items-end justify-center pb-0.5"
                                title="Drag to resize duration"
                              >
                                <span className="w-6 h-0.5 rounded-full bg-white/40" />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right-hand summary rail in Day View */}
      {mode === 'day' && (
        <aside className="hidden xl:flex flex-col w-[300px] shrink-0 border-l border-white/[0.08] bg-[#0d0f12] p-5 overflow-y-auto cal-scroll space-y-6">
          <div>
            <h3 className="font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#4e5666] mb-3">
              Day overview
            </h3>
            <div className="grid grid-cols-2 gap-3 pb-4 border-b border-white/[0.08]">
              <div>
                <div className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8b94a5]">
                  Scheduled
                </div>
                <div className="font-display text-[22px] font-bold text-[#f1f3f7] tabular-nums mt-0.5">
                  {totalScheduledMinutes === 0
                    ? '0m'
                    : formatDuration(0, totalScheduledMinutes, false)}
                </div>
              </div>
              <div>
                <div className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#8b94a5]">
                  Open blocks
                </div>
                <div className="font-display text-[22px] font-bold text-[#f1f3f7] tabular-nums mt-0.5">
                  {freeSlots.length}
                </div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#4e5666] mb-2.5">
              Available windows
            </h3>
            {freeSlots.length === 0 ? (
              <p className="text-[12.5px] text-[#4e5666]">Fully booked between 8 AM and 7 PM.</p>
            ) : (
              <div className="space-y-1.5">
                {freeSlots.map((slot) => (
                  <button
                    key={`${slot.startMinutes}-${slot.endMinutes}`}
                    type="button"
                    onClick={() =>
                      onCreateAtSlot(
                        dayKeyForRail,
                        slot.startMinutes,
                        Math.min(slot.startMinutes + 45, slot.endMinutes),
                      )
                    }
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-[3px] border border-white/[0.08] bg-[#14171d] hover:border-[#ff5c00]/60 hover:bg-[#ff5c00]/[0.06] transition-colors text-left cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5 font-mono text-[11px] tabular-nums text-[#f1f3f7]">
                      <Clock className="w-3.5 h-3.5 text-[#4e5666]" />
                      {formatMinutesLabel(slot.startMinutes, true)} –{' '}
                      {formatMinutesLabel(slot.endMinutes, true)}
                    </span>
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#ff5c00] font-semibold">
                      Book
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#4e5666] mb-2.5">
              Itinerary
            </h3>
            {dayRailOccurrences.length === 0 ? (
              <p className="text-[12.5px] text-[#4e5666]">Nothing scheduled yet.</p>
            ) : (
              <div className="space-y-1.5">
                {dayRailOccurrences.map((occ) => {
                  const cat = CATEGORY_MAP[occ.event.calendarId];
                  return (
                    <button
                      key={occ.occurrenceId}
                      type="button"
                      onClick={(e) => onSelectOccurrence(occ, e.currentTarget)}
                      className="w-full text-left p-2.5 rounded-[3px] border border-white/[0.04] bg-[#14171d] hover:border-white/[0.14] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-[6px] h-[6px] rounded-full shrink-0"
                          style={{ backgroundColor: cat.swatchHex }}
                        />
                        <span className="text-[12px] font-medium text-[#f1f3f7] truncate">
                          {occ.event.title}
                        </span>
                      </div>
                      <div className="mt-1 pl-[12px] font-mono text-[10.5px] text-[#8b94a5] tabular-nums">
                        {occ.event.allDay
                          ? 'All day'
                          : `${formatMinutesLabel(occ.event.startMinutes)} – ${formatMinutesLabel(occ.event.endMinutes)}`}
                      </div>
                      {occ.event.attendees.length > 0 && (
                        <div className="mt-1 pl-[12px] flex items-center gap-1 font-mono text-[10.5px] text-[#4e5666]">
                          <Users className="w-3 h-3" />
                          <span>{occ.event.attendees.length} attendees</span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
};
