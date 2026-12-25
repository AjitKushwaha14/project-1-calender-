import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  DAY_NAMES_MIN,
  MONTH_NAMES,
  addMonths,
  getMonthGridDays,
  isSameDay,
  isSameMonth,
  toDateKey,
} from '../utils/dateUtils';

interface MiniCalendarProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  eventDateKeys: Set<string>;
}

export const MiniCalendar: React.FC<MiniCalendarProps> = ({
  selectedDate,
  onSelectDate,
  eventDateKeys,
}) => {
  const [displayMonth, setDisplayMonth] = useState<Date>(
    () => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1),
  );

  useEffect(() => {
    setDisplayMonth(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));
  }, [selectedDate.getFullYear(), selectedDate.getMonth()]);

  const today = new Date();
  const days = getMonthGridDays(displayMonth);

  return (
    <div className="select-none">
      <div className="flex items-center justify-between mb-3">
        <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.1em] text-[#8b94a5]">
          {MONTH_NAMES[displayMonth.getMonth()]} {displayMonth.getFullYear()}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setDisplayMonth((prev) => addMonths(prev, -1))}
            className="w-6 h-6 flex items-center justify-center rounded-[3px] bg-white/[0.03] border border-white/[0.08] text-[#8b94a5] hover:text-[#f1f3f7] hover:bg-white/[0.07] transition-colors cursor-pointer"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => setDisplayMonth((prev) => addMonths(prev, 1))}
            className="w-6 h-6 flex items-center justify-center rounded-[3px] bg-white/[0.03] border border-white/[0.08] text-[#8b94a5] hover:text-[#f1f3f7] hover:bg-white/[0.07] transition-colors cursor-pointer"
            aria-label="Next month"
          >
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 mb-1.5 text-center">
        {DAY_NAMES_MIN.map((label, idx) => (
          <div
            key={idx}
            className="font-mono text-[10.5px] text-[#4e5666] flex items-center justify-center h-5"
          >
            {label}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1">
        {days.map((day) => {
          const key = toDateKey(day);
          const inMonth = isSameMonth(day, displayMonth);
          const isToday = isSameDay(day, today);
          const isSelected = isSameDay(day, selectedDate);
          const hasEvent = eventDateKeys.has(key);

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectDate(day)}
              className={`relative h-[26px] w-full flex flex-col items-center justify-center rounded-[2px] font-mono text-[11px] tabular-nums transition-colors cursor-pointer ${
                isToday
                  ? 'bg-[#ff5c00]/15 border border-[#ff5c00] text-[#ff5c00] font-semibold'
                  : isSelected
                    ? 'bg-white/[0.09] text-[#f1f3f7] font-medium border border-white/[0.12]'
                    : inMonth
                      ? 'text-[#8b94a5] hover:bg-white/[0.05] hover:text-[#f1f3f7]'
                      : 'text-[#4e5666]/50 hover:bg-white/[0.03] hover:text-[#8b94a5]'
              }`}
              aria-label={`${day.toDateString()}${hasEvent ? ', has events' : ''}`}
            >
              <span>{day.getDate()}</span>
              {hasEvent && !isToday && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-[2px] w-1 h-1 rounded-full bg-[#ff5c00]/75"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
