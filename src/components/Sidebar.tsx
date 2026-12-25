import React from 'react';
import { Check, Download, Plus, RotateCcw, X } from 'lucide-react';
import { CalendarEvent, CalendarId, CalendarOccurrence } from '../types/calendar';
import { CALENDAR_CATEGORIES, CATEGORY_MAP } from '../data/calendars';
import { formatMinutesLabel } from '../utils/dateUtils';
import { MiniCalendar } from './MiniCalendar';

interface SidebarProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  visibleCalendars: Record<CalendarId, boolean>;
  onToggleCalendar: (id: CalendarId) => void;
  calendarCounts: Record<CalendarId, number>;
  eventDateKeys: Set<string>;
  todayOccurrences: CalendarOccurrence[];
  onCreateNew: () => void;
  onSelectOccurrence: (occ: CalendarOccurrence, anchorEl?: HTMLElement | null) => void;
  onExportAll: () => void;
  onResetDemo: () => void;
  allEvents: CalendarEvent[];
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  selectedDate,
  onSelectDate,
  visibleCalendars,
  onToggleCalendar,
  calendarCounts,
  eventDateKeys,
  todayOccurrences,
  onCreateNew,
  onSelectOccurrence,
  onExportAll,
  onResetDemo,
  isOpenMobile,
  onCloseMobile,
}) => {
  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0d0f12] border-r border-white/[0.08] select-none">
      {/* Brand header */}
      <div className="h-16 px-6 flex items-center justify-between border-b border-white/[0.08] shrink-0">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectDate(new Date());
          }}
          className="flex items-center gap-2 font-display text-[20px] font-extrabold uppercase tracking-[-0.03em] text-[#f1f3f7] whitespace-nowrap shrink-0"
        >
          <span className="w-[7px] h-[7px] rounded-full bg-[#ff5c00] shrink-0" aria-hidden="true" />
          <span>Cadence</span>
        </a>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden w-8 h-8 flex items-center justify-center rounded-[3px] text-[#8b94a5] hover:text-[#f1f3f7] hover:bg-white/[0.06] cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto cal-scroll px-5 py-6 space-y-6">
        {/* Primary CTA */}
        <button
          type="button"
          onClick={() => {
            onCreateNew();
            onCloseMobile();
          }}
          className="w-full py-3 px-4 flex items-center justify-center gap-2 rounded-[4px] bg-[#ff5c00] hover:bg-[#ff701f] active:bg-[#e55200] text-[#0d0f12] text-[13px] font-semibold uppercase tracking-[0.05em] transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={2.6} />
          <span className="whitespace-nowrap">Schedule event</span>
        </button>

        {/* Mini Month Calendar */}
        <MiniCalendar
          selectedDate={selectedDate}
          onSelectDate={(d) => {
            onSelectDate(d);
            onCloseMobile();
          }}
          eventDateKeys={eventDateKeys}
        />

        {/* Calendar Filters */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#4e5666]">
              Calendars
            </h2>
          </div>
          <div className="space-y-0.5">
            {CALENDAR_CATEGORIES.map((cat) => {
              const checked = visibleCalendars[cat.id];
              const count = calendarCounts[cat.id] || 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onToggleCalendar(cat.id)}
                  className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-[3px] border border-transparent hover:bg-[#14171d] hover:border-white/[0.04] transition-colors text-left cursor-pointer"
                  aria-pressed={checked}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-2.5 h-2.5 rounded-[2px] flex items-center justify-center shrink-0 transition-opacity ${
                        checked ? 'opacity-100' : 'opacity-25 border border-white/30 bg-transparent'
                      }`}
                      style={checked ? { backgroundColor: cat.swatchHex } : undefined}
                    >
                      {checked && <Check className="w-2 h-2 text-[#0d0f12]" strokeWidth={4} />}
                    </span>
                    <span
                      className={`text-[13px] truncate ${
                        checked ? 'text-[#f1f3f7]' : 'text-[#4e5666] line-through'
                      }`}
                    >
                      {cat.name}
                    </span>
                  </span>
                  <span className="font-mono text-[10.5px] tabular-nums text-[#4e5666] shrink-0">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Today's Agenda preview */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#4e5666]">
              Today
            </h2>
            <span className="font-mono text-[10.5px] tabular-nums text-[#4e5666]">
              {todayOccurrences.length}
            </span>
          </div>

          {todayOccurrences.length === 0 ? (
            <p className="text-[12px] text-[#4e5666] leading-relaxed">
              No events scheduled for today.
            </p>
          ) : (
            <div className="space-y-1.5">
              {todayOccurrences.slice(0, 5).map((occ) => {
                const cat = CATEGORY_MAP[occ.event.calendarId];
                return (
                  <button
                    key={occ.occurrenceId}
                    type="button"
                    onClick={(e) => {
                      onSelectOccurrence(occ, e.currentTarget);
                      onCloseMobile();
                    }}
                    className="w-full px-2.5 py-2 rounded-[3px] bg-[#14171d] border border-white/[0.04] hover:border-white/[0.12] transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-[5px] h-[5px] rounded-full shrink-0"
                        style={{ backgroundColor: cat.swatchHex }}
                      />
                      <span className="text-[12px] font-medium text-[#f1f3f7] truncate">
                        {occ.event.title}
                      </span>
                    </div>
                    <div className="mt-1 pl-[11px] font-mono text-[10.5px] text-[#8b94a5] tabular-nums truncate">
                      {occ.event.allDay
                        ? 'All day'
                        : `${formatMinutesLabel(occ.event.startMinutes, true)} – ${formatMinutesLabel(occ.event.endMinutes, true)}`}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Footer actions */}
      <div className="px-5 py-4 border-t border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={onExportAll}
          className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.05em] text-[#8b94a5] hover:text-[#f1f3f7] transition-colors cursor-pointer whitespace-nowrap"
          title="Download all events as an .ics file"
        >
          <Download className="w-[13px] h-[13px]" />
          <span>Export .ics</span>
        </button>
        <button
          type="button"
          onClick={onResetDemo}
          className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.05em] text-[#8b94a5] hover:text-[#ff5c00] transition-colors cursor-pointer whitespace-nowrap"
          title="Restore sample schedule"
        >
          <RotateCcw className="w-[13px] h-[13px]" />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop 310px rail matching Variation 1 */}
      <aside className="hidden lg:block w-[310px] shrink-0 h-full">{sidebarContent}</aside>

      {/* Mobile slide-over drawer */}
      {isOpenMobile && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[300px] max-w-[88vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
