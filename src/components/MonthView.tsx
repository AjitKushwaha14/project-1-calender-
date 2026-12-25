import React, { useMemo, useState } from 'react';
import { Repeat, X } from 'lucide-react';
import { CalendarOccurrence } from '../types/calendar';
import { CATEGORY_MAP } from '../data/calendars';
import {
  DAY_NAMES_SHORT,
  formatMinutesLabel,
  getMonthGridDays,
  isSameDay,
  isSameMonth,
  toDateKey,
} from '../utils/dateUtils';

interface MonthViewProps {
  anchorDate: Date;
  occurrences: CalendarOccurrence[];
  onCreateAtSlot: (dateKey: string, startMinutes: number, endMinutes: number) => void;
  onSelectOccurrence: (occ: CalendarOccurrence, anchorEl?: HTMLElement | null) => void;
  onMoveEventDate: (eventId: string, newDateKey: string) => void;
}

export const MonthView: React.FC<MonthViewProps> = ({
  anchorDate,
  occurrences,
  onCreateAtSlot,
  onSelectOccurrence,
  onMoveEventDate,
}) => {
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);
  const [overflowDate, setOverflowDate] = useState<string | null>(null);

  const today = new Date();
  const gridDays = useMemo(() => getMonthGridDays(anchorDate), [anchorDate]);

  const byDate = useMemo(() => {
    const map = new Map<string, CalendarOccurrence[]>();
    for (const occ of occurrences) {
      const list = map.get(occ.date) || [];
      list.push(occ);
      map.set(occ.date, list);
    }
    return map;
  }, [occurrences]);

  const MAX_VISIBLE = 3;

  return (
    <div className="flex flex-col h-full bg-[#0d0f12] select-none">
      {/* Weekday header */}
      <div className="grid grid-cols-7 border-b border-white/[0.08] bg-white/[0.015] shrink-0">
        {DAY_NAMES_SHORT.map((name, i) => (
          <div
            key={name}
            className={`px-3.5 py-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#4e5666] ${
              i < 6 ? 'border-r border-white/[0.08]' : ''
            }`}
          >
            {name}
          </div>
        ))}
      </div>

      {/* 6-row month grid */}
      <div className="flex-1 grid grid-cols-7 grid-rows-6 min-h-0">
        {gridDays.map((day, index) => {
          const dateKey = toDateKey(day);
          const inMonth = isSameMonth(day, anchorDate);
          const isToday = isSameDay(day, today);
          const dayItems = byDate.get(dateKey) || [];
          const visibleItems = dayItems.slice(0, MAX_VISIBLE);
          const hiddenCount = dayItems.length - visibleItems.length;
          const isDropTarget = dragOverDate === dateKey;
          const isLastCol = index % 7 === 6;
          const isLastRow = index >= 35;

          return (
            <div
              key={dateKey}
              onClick={() => onCreateAtSlot(dateKey, 10 * 60, 11 * 60)}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (dragOverDate !== dateKey) setDragOverDate(dateKey);
              }}
              onDragLeave={() => {
                if (dragOverDate === dateKey) setDragOverDate(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverDate(null);
                const eventId = e.dataTransfer.getData('text/cadence-event-id');
                if (eventId) {
                  onMoveEventDate(eventId, dateKey);
                }
              }}
              className={`relative flex flex-col min-w-0 min-h-[100px] px-2.5 py-2 transition-colors cursor-pointer ${
                !isLastCol ? 'border-r border-white/[0.04]' : ''
              } ${!isLastRow ? 'border-b border-white/[0.04]' : ''} ${
                isDropTarget
                  ? 'bg-[#ff5c00]/[0.08] ring-1 ring-inset ring-[#ff5c00]/60'
                  : isToday
                    ? 'bg-[#ff5c00]/[0.03]'
                    : inMonth
                      ? 'bg-[#0d0f12] hover:bg-white/[0.02]'
                      : 'bg-white/[0.007] hover:bg-white/[0.02]'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span
                  className={`font-mono text-[12px] tabular-nums leading-tight ${
                    isToday
                      ? 'text-[#ff5c00] font-bold border-b-[1.5px] border-[#ff5c00] pb-[1px]'
                      : inMonth
                        ? 'text-[#8b94a5] font-medium'
                        : 'text-[#4e5666]/45'
                  }`}
                >
                  {day.getDate() === 1 && !isToday
                    ? `${day.toLocaleString('en-US', { month: 'short' })} 1`
                    : day.getDate()}
                </span>
              </div>

              <div className="flex-1 flex flex-col gap-[3px] min-h-0 overflow-hidden">
                {visibleItems.map((occ) => {
                  const cat = CATEGORY_MAP[occ.event.calendarId];
                  const isDeclined = occ.event.myRsvp === 'declined';
                  return (
                    <button
                      key={occ.occurrenceId}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/cadence-event-id', occ.event.id);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectOccurrence(occ, e.currentTarget);
                      }}
                      className={`group w-full flex items-center gap-1.5 px-1.5 py-[2.5px] rounded-[2px] border text-left text-[11px] leading-tight transition-colors cursor-pointer ${cat.bgClass} ${cat.bgHoverClass} ${cat.borderClass} ${cat.textClass} ${
                        isDeclined ? 'opacity-45 line-through' : ''
                      }`}
                    >
                      {!occ.event.allDay && (
                        <span className="font-mono tabular-nums text-[10px] opacity-80 shrink-0 hidden xl:inline">
                          {formatMinutesLabel(occ.event.startMinutes, true)}
                        </span>
                      )}
                      <span className="truncate font-medium flex-1">{occ.event.title}</span>
                      {occ.event.recurrence !== 'none' && (
                        <Repeat className="w-2.5 h-2.5 opacity-60 shrink-0" />
                      )}
                    </button>
                  );
                })}

                {hiddenCount > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOverflowDate(dateKey);
                    }}
                    className="px-1.5 py-0.5 text-left font-mono text-[10.5px] text-[#8b94a5] hover:text-[#ff5c00] hover:bg-white/[0.04] rounded-[2px] transition-colors cursor-pointer"
                  >
                    +{hiddenCount} more
                  </button>
                )}
              </div>

              {/* Overflow day list popover */}
              {overflowDate === dateKey && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute left-1 right-1 top-8 z-30 bg-[#14171d] border border-white/[0.12] rounded-[4px] shadow-2xl p-2.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between pb-1.5 border-b border-white/[0.08]">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#f1f3f7] tabular-nums">
                      {day.toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => setOverflowDate(null)}
                      className="p-0.5 rounded-[2px] text-[#8b94a5] hover:text-[#f1f3f7] hover:bg-white/[0.06] cursor-pointer"
                      aria-label="Close day list"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="max-h-48 overflow-y-auto cal-scroll space-y-1">
                    {dayItems.map((occ) => {
                      const cat = CATEGORY_MAP[occ.event.calendarId];
                      return (
                        <button
                          key={occ.occurrenceId}
                          type="button"
                          onClick={(e) => {
                            setOverflowDate(null);
                            onSelectOccurrence(occ, e.currentTarget);
                          }}
                          className={`w-full flex items-center gap-1.5 px-2 py-1 rounded-[2px] border text-left text-[11px] cursor-pointer ${cat.bgClass} ${cat.bgHoverClass} ${cat.borderClass} ${cat.textClass}`}
                        >
                          <span className="truncate font-medium flex-1">{occ.event.title}</span>
                          {!occ.event.allDay && (
                            <span className="text-[10px] font-mono tabular-nums opacity-75 shrink-0">
                              {formatMinutesLabel(occ.event.startMinutes, true)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
