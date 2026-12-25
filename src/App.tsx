import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Keyboard,
  Menu,
  Plus,
  Search,
  Undo2,
  X,
} from 'lucide-react';
import {
  CalendarEvent,
  CalendarId,
  CalendarOccurrence,
  CalendarView,
  EventDraft,
  RsvpStatus,
} from './types/calendar';
import {
  createInitialEvents,
  generateId,
  loadEvents,
  saveEvents,
} from './data/calendars';
import {
  addDays,
  addMonths,
  expandEventsInRange,
  formatHeaderRange,
  formatMinutesLabel,
  getMonthGridDays,
  getWeekDays,
  startOfDay,
  toDateKey,
} from './utils/dateUtils';
import { downloadIcsFile } from './utils/icsUtils';
import { Sidebar } from './components/Sidebar';
import { MonthView } from './components/MonthView';
import { TimeGridView } from './components/TimeGridView';
import { AgendaView } from './components/AgendaView';
import { EventModal } from './components/EventModal';
import { EventPopover } from './components/EventPopover';
import { ShortcutsModal } from './components/ShortcutsModal';

interface ToastMessage {
  id: string;
  text: string;
  undoAction?: () => void;
}

const DEFAULT_VISIBLE: Record<CalendarId, boolean> = {
  work: true,
  focus: true,
  external: true,
  personal: true,
  deadlines: true,
};

function makeEmptyDraft(dateKey: string, startMinutes = 10 * 60, endMinutes = 10 * 60 + 45): EventDraft {
  return {
    title: '',
    type: 'meeting',
    calendarId: 'work',
    date: dateKey,
    startMinutes,
    endMinutes,
    allDay: false,
    location: '',
    meetingUrl: '',
    description: '',
    attendees: [],
    recurrence: 'none',
    reminderMinutes: 15,
    myRsvp: 'accepted',
  };
}

function eventToDraft(event: CalendarEvent): EventDraft {
  return {
    id: event.id,
    title: event.title,
    type: event.type,
    calendarId: event.calendarId,
    date: event.date,
    startMinutes: event.startMinutes,
    endMinutes: event.endMinutes,
    allDay: event.allDay,
    location: event.location,
    meetingUrl: event.meetingUrl,
    description: event.description,
    attendees: event.attendees,
    recurrence: event.recurrence,
    recurrenceEndDate: event.recurrenceEndDate,
    reminderMinutes: event.reminderMinutes,
    myRsvp: event.myRsvp,
  };
}

export default function App() {
  const [events, setEvents] = useState<CalendarEvent[]>(() => loadEvents());
  const [view, setView] = useState<CalendarView>('month');
  const [anchorDate, setAnchorDate] = useState<Date>(() => startOfDay(new Date()));
  const [visibleCalendars, setVisibleCalendars] =
    useState<Record<CalendarId, boolean>>(DEFAULT_VISIBLE);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalDraft, setModalDraft] = useState<EventDraft>(() =>
    makeEmptyDraft(toDateKey(new Date())),
  );
  const [inspectedOccurrence, setInspectedOccurrence] = useState<CalendarOccurrence | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const searchRef = useRef<HTMLInputElement | null>(null);
  const firedRemindersRef = useRef<Set<string>>(new Set());
  const toastTimerRef = useRef<number | null>(null);

  // Persist changes to localStorage
  useEffect(() => {
    saveEvents(events);
  }, [events]);

  const showToast = useCallback((text: string, undoAction?: () => void) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: generateId('toast'), text, undoAction });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 5000);
  }, []);

  // In-app reminder watcher (checks every 30s for upcoming events today)
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date();
      const todayStart = startOfDay(now);
      const todayOccs = expandEventsInRange(events, todayStart, todayStart);
      const nowMinutes = now.getHours() * 60 + now.getMinutes();

      for (const occ of todayOccs) {
        if (occ.event.allDay || occ.event.reminderMinutes === null) continue;
        const triggerAt = occ.event.startMinutes - occ.event.reminderMinutes;
        const reminderKey = `${occ.occurrenceId}::${occ.event.reminderMinutes}`;
        if (
          !firedRemindersRef.current.has(reminderKey) &&
          nowMinutes === triggerAt &&
          occ.event.myRsvp !== 'declined'
        ) {
          firedRemindersRef.current.add(reminderKey);
          showToast(
            `Reminder: "${occ.event.title}" starts at ${formatMinutesLabel(occ.event.startMinutes)}`,
          );
        }
      }
    };

    checkReminders();
    const id = window.setInterval(checkReminders, 30000);
    return () => window.clearInterval(id);
  }, [events, showToast]);

  // Filter events by visible calendars & search query
  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((event) => {
      if (!visibleCalendars[event.calendarId]) return false;
      if (!q) return true;
      return (
        event.title.toLowerCase().includes(q) ||
        event.description.toLowerCase().includes(q) ||
        event.location.toLowerCase().includes(q) ||
        event.attendees.some(
          (a) => a.name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q),
        )
      );
    });
  }, [events, visibleCalendars, searchQuery]);

  // Expand occurrences for current view window
  const visibleOccurrences = useMemo(() => {
    if (view === 'month') {
      const days = getMonthGridDays(anchorDate);
      return expandEventsInRange(filteredEvents, days[0], days[days.length - 1]);
    }
    if (view === 'week') {
      const days = getWeekDays(anchorDate);
      return expandEventsInRange(filteredEvents, days[0], days[6]);
    }
    if (view === 'day') {
      return expandEventsInRange(filteredEvents, anchorDate, anchorDate);
    }
    // Agenda shows 60 days from 7 days before anchor
    const start = addDays(anchorDate, -7);
    const end = addDays(anchorDate, 60);
    return expandEventsInRange(filteredEvents, start, end);
  }, [view, anchorDate, filteredEvents]);

  // Expand broader range for MiniCalendar event indicator dots
  const miniCalendarDateKeys = useMemo(() => {
    const start = addMonths(anchorDate, -1);
    const end = addMonths(anchorDate, 2);
    const occs = expandEventsInRange(filteredEvents, start, end);
    return new Set(occs.map((o) => o.date));
  }, [anchorDate, filteredEvents]);

  const todayOccurrences = useMemo(() => {
    const today = startOfDay(new Date());
    return expandEventsInRange(filteredEvents, today, today);
  }, [filteredEvents]);

  const calendarCounts = useMemo(() => {
    const counts: Record<CalendarId, number> = {
      work: 0,
      focus: 0,
      external: 0,
      personal: 0,
      deadlines: 0,
    };
    for (const ev of events) {
      counts[ev.calendarId] = (counts[ev.calendarId] || 0) + 1;
    }
    return counts;
  }, [events]);

  // Navigation handlers
  const handlePrev = useCallback(() => {
    setAnchorDate((prev) => {
      if (view === 'month' || view === 'agenda') return addMonths(prev, -1);
      if (view === 'week') return addDays(prev, -7);
      return addDays(prev, -1);
    });
  }, [view]);

  const handleNext = useCallback(() => {
    setAnchorDate((prev) => {
      if (view === 'month' || view === 'agenda') return addMonths(prev, 1);
      if (view === 'week') return addDays(prev, 7);
      return addDays(prev, 1);
    });
  }, [view]);

  const handleToday = useCallback(() => {
    setAnchorDate(startOfDay(new Date()));
  }, []);

  const openCreateModal = useCallback(
    (dateKey?: string, startMinutes = 10 * 60, endMinutes = 10 * 60 + 45) => {
      const targetKey = dateKey || toDateKey(anchorDate);
      setInspectedOccurrence(null);
      setModalDraft(makeEmptyDraft(targetKey, startMinutes, endMinutes));
      setModalOpen(true);
    },
    [anchorDate],
  );

  const openEditModal = useCallback((event: CalendarEvent) => {
    setInspectedOccurrence(null);
    setModalDraft(eventToDraft(event));
    setModalOpen(true);
  }, []);

  const handleSaveDraft = useCallback(
    (draft: EventDraft) => {
      const nowIso = new Date().toISOString();
      if (draft.id) {
        setEvents((prev) =>
          prev.map((ev) =>
            ev.id === draft.id
              ? {
                  ...ev,
                  ...draft,
                  id: ev.id,
                  updatedAt: nowIso,
                }
              : ev,
          ),
        );
        showToast(`Updated "${draft.title}"`);
      } else {
        const created: CalendarEvent = {
          ...draft,
          id: generateId('evt'),
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        setEvents((prev) => [...prev, created]);
        // Automatically ensure the category is visible when adding a new event
        setVisibleCalendars((prev) => ({ ...prev, [created.calendarId]: true }));
        showToast(`Scheduled "${created.title}"`);
      }
      setModalOpen(false);
    },
    [showToast],
  );

  const handleDeleteEvent = useCallback(
    (eventId: string) => {
      const removed = events.find((e) => e.id === eventId);
      if (!removed) return;
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
      setModalOpen(false);
      setInspectedOccurrence(null);
      showToast(`Deleted "${removed.title}"`, () => {
        setEvents((prev) => [...prev, removed]);
      });
    },
    [events, showToast],
  );

  const handleDuplicateEvent = useCallback(
    (source: CalendarEvent | EventDraft) => {
      const nowIso = new Date().toISOString();
      const copy: CalendarEvent = {
        ...source,
        id: generateId('evt'),
        title: `${source.title.trim() || 'Untitled'} (Copy)`,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setEvents((prev) => [...prev, copy]);
      setModalOpen(false);
      showToast(`Duplicated "${source.title}"`);
    },
    [showToast],
  );

  const handleMoveEventDate = useCallback(
    (eventId: string, newDateKey: string) => {
      const target = events.find((e) => e.id === eventId);
      if (!target || target.date === newDateKey) return;
      const prevDate = target.date;
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === eventId ? { ...ev, date: newDateKey, updatedAt: new Date().toISOString() } : ev,
        ),
      );
      showToast(`Moved "${target.title}" to ${newDateKey}`, () => {
        setEvents((prev) =>
          prev.map((ev) => (ev.id === eventId ? { ...ev, date: prevDate } : ev)),
        );
      });
    },
    [events, showToast],
  );

  const handleMoveEventTime = useCallback(
    (eventId: string, newDateKey: string, newStartMinutes: number) => {
      const target = events.find((e) => e.id === eventId);
      if (!target) return;
      const duration = Math.max(15, target.endMinutes - target.startMinutes);
      const clampedStart = Math.max(0, Math.min(1440 - duration, newStartMinutes));
      const clampedEnd = Math.min(1440, clampedStart + duration);
      const prevSnapshot = {
        date: target.date,
        startMinutes: target.startMinutes,
        endMinutes: target.endMinutes,
      };
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === eventId
            ? {
                ...ev,
                date: newDateKey,
                startMinutes: clampedStart,
                endMinutes: clampedEnd,
                updatedAt: new Date().toISOString(),
              }
            : ev,
        ),
      );
      showToast(
        `Rescheduled "${target.title}" to ${formatMinutesLabel(clampedStart, true)}`,
        () => {
          setEvents((prev) =>
            prev.map((ev) => (ev.id === eventId ? { ...ev, ...prevSnapshot } : ev)),
          );
        },
      );
    },
    [events, showToast],
  );

  const handleResizeEventDuration = useCallback((eventId: string, newEndMinutes: number) => {
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === eventId && newEndMinutes > ev.startMinutes
          ? { ...ev, endMinutes: Math.min(1440, newEndMinutes), updatedAt: new Date().toISOString() }
          : ev,
      ),
    );
  }, []);

  const handleChangeRsvp = useCallback((eventId: string, status: RsvpStatus) => {
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === eventId ? { ...ev, myRsvp: status, updatedAt: new Date().toISOString() } : ev,
      ),
    );
    setInspectedOccurrence((prev) =>
      prev && prev.event.id === eventId
        ? { ...prev, event: { ...prev.event, myRsvp: status } }
        : prev,
    );
  }, []);

  const handleDownloadSingleIcs = useCallback((source: CalendarEvent | EventDraft) => {
    const asEvent: CalendarEvent = {
      ...source,
      id: source.id || generateId('evt'),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    downloadIcsFile(asEvent.title || 'event', [asEvent]);
    showToast(`Downloaded "${asEvent.title}.ics"`);
  }, [showToast]);

  const handleExportAll = useCallback(() => {
    downloadIcsFile('cadence-calendar', events);
    showToast(`Exported ${events.length} events to .ics`);
  }, [events, showToast]);

  const handleResetDemo = useCallback(() => {
    const previous = events;
    const fresh = createInitialEvents(new Date());
    setEvents(fresh);
    setVisibleCalendars(DEFAULT_VISIBLE);
    setSearchQuery('');
    setAnchorDate(startOfDay(new Date()));
    showToast('Restored sample schedule', () => setEvents(previous));
  }, [events, showToast]);

  const handleToggleCalendar = useCallback((id: CalendarId) => {
    setVisibleCalendars((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        if (modalOpen) setModalOpen(false);
        else if (inspectedOccurrence) setInspectedOccurrence(null);
        else if (shortcutsOpen) setShortcutsOpen(false);
        else if (mobileSidebarOpen) setMobileSidebarOpen(false);
        return;
      }

      if (isTyping || modalOpen || e.metaKey || e.ctrlKey || e.altKey) return;

      const lower = e.key.toLowerCase();
      if (lower === 'c') {
        e.preventDefault();
        openCreateModal();
      } else if (lower === 't') {
        handleToday();
      } else if (lower === 'm') {
        setView('month');
      } else if (lower === 'w') {
        setView('week');
      } else if (lower === 'd') {
        setView('day');
      } else if (lower === 'a') {
        setView('agenda');
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === '/') {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === '?') {
        setShortcutsOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    modalOpen,
    inspectedOccurrence,
    shortcutsOpen,
    mobileSidebarOpen,
    openCreateModal,
    handleToday,
    handlePrev,
    handleNext,
  ]);

  return (
    <div className="h-screen w-screen flex overflow-hidden bg-[#0d0f12] text-[#f1f3f7]">
      <Sidebar
        selectedDate={anchorDate}
        onSelectDate={(d) => setAnchorDate(startOfDay(d))}
        visibleCalendars={visibleCalendars}
        onToggleCalendar={handleToggleCalendar}
        calendarCounts={calendarCounts}
        eventDateKeys={miniCalendarDateKeys}
        todayOccurrences={todayOccurrences}
        onCreateNew={() => openCreateModal()}
        onSelectOccurrence={(occ) => setInspectedOccurrence(occ)}
        onExportAll={handleExportAll}
        onResetDemo={handleResetDemo}
        allEvents={events}
        isOpenMobile={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#0d0f12]">
        {/* Top Toolbar (64px matching Variation 1) */}
        <header className="h-16 px-4 sm:px-6 border-b border-white/[0.08] flex items-center justify-between gap-4 shrink-0 bg-[#0d0f12]">
          {/* Left: Mobile menu + Date navigation + Syne Heading */}
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden w-8 h-8 flex items-center justify-center rounded-[3px] border border-white/[0.08] bg-white/[0.03] text-[#8b94a5] hover:text-[#f1f3f7] shrink-0 cursor-pointer"
              aria-label="Open calendar sidebar"
            >
              <Menu className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleToday}
              className="px-3 py-1.5 rounded-[3px] border border-white/[0.08] bg-transparent font-mono text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[#f1f3f7] hover:bg-white/[0.05] hover:border-white/[0.16] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Today
            </button>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handlePrev}
                className="w-6 h-6 flex items-center justify-center rounded-[3px] bg-white/[0.03] border border-white/[0.08] text-[#8b94a5] hover:text-[#f1f3f7] hover:bg-white/[0.07] transition-colors cursor-pointer"
                aria-label="Previous period"
              >
                <ChevronLeft className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="w-6 h-6 flex items-center justify-center rounded-[3px] bg-white/[0.03] border border-white/[0.08] text-[#8b94a5] hover:text-[#f1f3f7] hover:bg-white/[0.07] transition-colors cursor-pointer"
                aria-label="Next period"
              >
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            <h1 className="font-display text-[17px] sm:text-[24px] font-bold tracking-[-0.03em] text-[#f1f3f7] truncate tabular-nums">
              {formatHeaderRange(view, anchorDate)}
            </h1>
          </div>

          {/* Right: Search + View Switcher + Shortcuts + Quick Mobile Add */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden md:flex items-center relative">
              <Search className="w-[13px] h-[13px] text-[#4e5666] absolute left-2.5 pointer-events-none" />
              <input
                ref={searchRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search..."
                aria-label="Search events"
                className="w-[180px] xl:w-[210px] py-[6px] pl-[30px] pr-7 rounded-[3px] border border-white/[0.08] bg-[#14171d] focus:border-[#ff5c00]/70 font-mono text-[12px] text-[#f1f3f7] placeholder:text-[#4e5666] outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-1.5 p-0.5 rounded-[2px] text-[#4e5666] hover:text-[#f1f3f7] cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* View switcher segmented control */}
            <div
              className="hidden sm:flex items-center p-[2px] bg-[#14171d] border border-white/[0.08] rounded-[4px] shrink-0"
              role="tablist"
              aria-label="Calendar view"
            >
              {(['month', 'week', 'day', 'agenda'] as CalendarView[]).map((v) => {
                const active = view === v;
                return (
                  <button
                    key={v}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setView(v)}
                    className={`px-2.5 py-1 rounded-[2px] font-mono text-[11px] uppercase tracking-[0.06em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white/[0.07] text-[#ff5c00] font-semibold'
                        : 'text-[#8b94a5] hover:text-[#f1f3f7]'
                    }`}
                  >
                    {v}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              className="hidden xl:flex w-7 h-7 items-center justify-center rounded-[3px] border border-white/[0.08] bg-[#14171d] text-[#4e5666] hover:text-[#f1f3f7] hover:border-white/[0.16] transition-colors cursor-pointer"
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts (?)"
            >
              <Keyboard className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => openCreateModal()}
              className="lg:hidden h-8 px-2.5 rounded-[3px] bg-[#ff5c00] hover:bg-[#ff701f] text-[#0d0f12] font-mono text-[11px] font-semibold uppercase tracking-[0.05em] flex items-center gap-1 cursor-pointer shrink-0"
              aria-label="Schedule event"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
              <span className="hidden xs:inline">New</span>
            </button>
          </div>
        </header>

        {/* Compact mobile view switcher */}
        <div className="sm:hidden px-3 py-2 border-b border-white/[0.08] flex items-center justify-between gap-2 bg-[#14171d]/50 shrink-0">
          <div className="inline-flex items-center p-[2px] bg-[#14171d] border border-white/[0.08] rounded-[4px]">
            {(['month', 'week', 'day', 'agenda'] as CalendarView[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`px-2.5 py-1 rounded-[2px] font-mono text-[10.5px] uppercase tracking-[0.05em] transition-colors ${
                  view === v ? 'bg-white/[0.08] text-[#ff5c00] font-semibold' : 'text-[#8b94a5]'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
          <span className="font-mono text-[10.5px] tabular-nums text-[#4e5666]">
            {visibleOccurrences.length} shown
          </span>
        </div>

        {/* Active View Canvas */}
        <main className="flex-1 min-h-0 overflow-hidden relative">
          {view === 'month' && (
            <MonthView
              anchorDate={anchorDate}
              occurrences={visibleOccurrences}
              onCreateAtSlot={openCreateModal}
              onSelectOccurrence={(occ) => setInspectedOccurrence(occ)}
              onMoveEventDate={handleMoveEventDate}
            />
          )}

          {(view === 'week' || view === 'day') && (
            <TimeGridView
              mode={view}
              anchorDate={anchorDate}
              occurrences={visibleOccurrences}
              onCreateAtSlot={openCreateModal}
              onSelectOccurrence={(occ) => setInspectedOccurrence(occ)}
              onMoveEventTime={handleMoveEventTime}
              onResizeEventDuration={handleResizeEventDuration}
            />
          )}

          {view === 'agenda' && (
            <AgendaView
              occurrences={visibleOccurrences}
              searchQuery={searchQuery}
              onCreateNew={() => openCreateModal()}
              onEditEvent={openEditModal}
              onDuplicateEvent={handleDuplicateEvent}
              onDeleteEvent={handleDeleteEvent}
              onDownloadIcs={handleDownloadSingleIcs}
              onChangeRsvp={handleChangeRsvp}
            />
          )}
        </main>
      </div>

      {/* Event inspection popover */}
      <EventPopover
        occurrence={inspectedOccurrence}
        onClose={() => setInspectedOccurrence(null)}
        onEdit={openEditModal}
        onDuplicate={handleDuplicateEvent}
        onDelete={handleDeleteEvent}
        onDownloadIcs={handleDownloadSingleIcs}
        onChangeRsvp={handleChangeRsvp}
      />

      {/* Create / Edit event modal */}
      <EventModal
        isOpen={modalOpen}
        initialDraft={modalDraft}
        existingEvents={events}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveDraft}
        onDelete={handleDeleteEvent}
        onDuplicate={handleDuplicateEvent}
        onDownloadIcs={handleDownloadSingleIcs}
      />

      {/* Keyboard shortcuts overlay */}
      <ShortcutsModal isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      {/* Toast notification with optional Undo */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2.5 rounded-[4px] bg-[#14171d] border border-white/[0.14] text-[#f1f3f7] font-mono text-[12px] shadow-2xl"
        >
          <span>{toast.text}</span>
          {toast.undoAction && (
            <button
              type="button"
              onClick={() => {
                toast.undoAction?.();
                setToast(null);
              }}
              className="flex items-center gap-1 text-[#ff5c00] hover:text-[#ff701f] font-semibold uppercase tracking-[0.04em] cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-[#4e5666] hover:text-[#f1f3f7] cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
