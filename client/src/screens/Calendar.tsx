import { useEffect, useMemo, useRef, useState } from 'react';
import {
  api,
  type CalendarEvent,
  type CalendarFeed,
  type CalendarFeedId,
  type CalendarRange,
  type Person,
  isRefusal,
} from '../api.ts';
import { kept } from '../kept.ts';
import { LONG_DATE, Masthead, plural, SHORT_DATE } from '../ui.tsx';
import { lockBodyScroll } from '../App.tsx';
import { Icon } from '../icons.tsx';

/**
 * THE CALENDAR — the month.
 *
 * A read-only mirror of two Google feeds. Nothing here writes to Google, and
 * nothing here filters, hides or rewrites a title: a work event's title is
 * printed exactly as it arrived, with its feed's label in front of it. The
 * only thing this screen decides is where a day sits in the grid.
 *
 * Dates are YYYY-MM-DD strings throughout, anchored at UTC noon whenever a
 * Date is needed, so no arithmetic can fall through a DST seam.
 */

const WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'] as const;
const MONTHS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
] as const;

/*
 * The page is the jewel ground (--on-*); every day cell and the day detail paint
 * cream (--ink*). No colour here is transitioned: feed and today marks arrive by
 * attribute. --ink-3 is below the contrast floor on these surfaces, so quietness
 * comes from size. The cal-* class names are hooks for tests.
 */
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line';
const TAP = 'cursor-pointer touch-manipulation';
const PLAIN_BUTTON = `${TAP} rounded-(--radius-sm) border border-line-soft font-display`;
const INSET = 'shadow-[inset_-1px_-1px_0_var(--line-soft)]';
const INSET_TODAY = 'shadow-[inset_-1px_-1px_0_var(--line-soft),inset_0_3px_0_var(--cal-today)]';
const FEED_TEXT: Record<CalendarFeedId, string> = { family: 'text-cal-family', work: 'text-cal-work' };

export const CAL = {
  page: 'cal-page mx-auto my-0 box-border w-full min-w-0 max-w-[1120px] pb-12 text-on-bg [&_*]:box-border [&_*::before]:box-border [&_*::after]:box-border [&_.subline]:[text-wrap:balance]!',
  // 7 × 44 = 308px: on a 320px phone only 4px of rail fits beside the grid.
  stack: 'cal-stack w-full min-w-0 px-4 py-0 max-[431px]:px-1',
  legend: 'cal-legend mx-0 mt-0 mb-4 flex list-none flex-wrap gap-x-6 gap-y-2 p-0',
  legendRow: 'cal-legend-row flex min-w-0 flex-wrap items-baseline gap-2 leading-[1.5]',
  swatch: 'size-2.5 flex-[0_0_auto] rounded-full [transform:translateY(1px)]',
  swatchFeed: { family: 'bg-on-cal-family', work: 'bg-on-cal-work' } as Record<CalendarFeedId, string>,
  legendLabel: 'cal-legend-label font-display text-[13px]',
  legendFeed: { family: 'text-on-cal-family', work: 'text-on-cal-work' } as Record<CalendarFeedId, string>,
  legendNote: 'cal-legend-note text-[12px] text-on-bg-2',
  quiet: 'cal-quiet mx-0 mt-0 mb-4 text-[14px] leading-[1.5] text-on-bg-2',
  viewbar: 'cal-viewbar mb-2 grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2',
  viewtoggle: 'cal-viewtoggle grid min-w-0 max-w-[240px] grid-cols-[repeat(2,minmax(0,1fr))] gap-px',
  view: `cal-view ${PLAIN_BUTTON} ${FOCUS} min-h-11 min-w-11 px-4 py-2 text-[13px]`,
  viewOff: 'bg-surface-3 text-ink-2 min-[1100px]:bg-surface-2',
  viewOn: 'bg-surface-2 font-bold text-ink underline [border:3px_double_var(--ink)] min-[1100px]:bg-surface min-[1100px]:underline-offset-[.2em] min-[1100px]:[border:3px_double_var(--gold-ink)]',
  todayBtn: `cal-today-btn ${PLAIN_BUTTON} min-h-11 min-w-11 bg-surface-2 px-4 py-2 text-[13px] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-cal-today`,
  monthbar: 'cal-monthbar mb-3 grid min-w-0 grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2',
  step: `cal-step ${PLAIN_BUTTON} ${FOCUS} h-11 min-h-11 w-11 min-w-11 bg-surface-2 p-0 text-[22px] leading-none text-ink`,
  monthTitle: 'cal-month-title m-0 text-center font-display text-[20px] font-semibold text-on-bg',
  body: 'cal-body grid min-w-0 grid-cols-[minmax(0,1fr)] [align-items:start] gap-4',
  bodyOpen: 'min-[1100px]:grid-cols-[minmax(0,1fr)_340px]',
  // clip, never hidden: hidden would make this a scroll container.
  gridWrap: 'cal-grid-wrap min-w-0 overflow-x-clip',
  week: 'cal-week grid min-w-0 grid-cols-[repeat(7,minmax(0,1fr))] gap-0',
  weekdays: 'cal-weekdays grid min-w-0 grid-cols-[repeat(7,minmax(0,1fr))] gap-0',
  weekday: 'cal-weekday min-w-0 overflow-hidden px-0 pt-0 pb-1 text-center font-display text-[12px] tracking-[.06em] text-ellipsis whitespace-nowrap text-on-bg-2',
  grid: 'cal-grid min-w-0 overflow-hidden rounded-(--radius-sm) border border-line-soft',
  slot: 'min-w-0',
  // A day cell is the whole tap target: the chips inside are printing, not controls.
  cell: `cal-cell ${TAP} grid min-h-14 w-full min-w-0 [align-content:start] gap-0.5 rounded-none border-0 px-[3px] py-1 text-left font-body focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-line max-[431px]:px-0.5 min-[700px]:min-h-[84px]`,
  // Every date sits in one 24px square, so today's ring is a circle around its number.
  cellDate: 'cal-cell-date grid size-6 place-items-center font-display text-[13px] leading-[1.1] max-[431px]:text-[12px]',
  cellEvents: 'cal-cell-events flex min-w-0 flex-wrap gap-0.5 min-[700px]:flex-col min-[700px]:flex-nowrap min-[700px]:items-stretch',
  cellMore: 'cal-cell-more text-[12px] leading-[1.2] text-ink-2',
  chip: 'cal-chip flex min-w-0 items-baseline gap-[3px] text-[12px] leading-[1.25] min-[700px]:items-center min-[700px]:overflow-hidden min-[700px]:whitespace-nowrap',
  chipDot: 'size-[7px] flex-[0_0_auto] rounded-full bg-current [transform:translateY(-1px)]',
  // A dot alone below 700px: the words leave the screen, never the accessibility tree.
  chipText:
    'cal-chip-text absolute -m-px h-px w-px overflow-hidden p-0 whitespace-nowrap [clip-path:inset(50%)] ' +
    'min-[700px]:static min-[700px]:m-0 min-[700px]:h-auto min-[700px]:w-auto min-[700px]:min-w-0 min-[700px]:text-ellipsis min-[700px]:[clip-path:none]',
  chipTime: 'cal-chip-time mr-[0.3em] font-semibold',
  chipFeed: 'font-semibold',
  wk: 'cal-wk grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2 min-[700px]:grid-cols-[repeat(7,minmax(0,1fr))] min-[700px]:gap-0',
  wkDay: `cal-wk-day ${TAP} grid min-h-11 w-full min-w-0 [align-content:start] gap-2 rounded-(--radius-sm) border-0 p-3 text-left font-body text-ink wrap-anywhere focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-line`,
  wkHead: 'cal-wk-head font-display text-[12px] leading-[1.2]',
  wkList: 'grid min-w-0 gap-1',
  wkChip: 'cal-wk-chip min-w-0 text-[12px] leading-[1.25] wrap-anywhere',
  wkTime: 'cal-wk-time mr-[.3em] text-[12px] font-semibold',
  wkEmpty: 'text-[12px] text-ink-2',
  backdrop: 'cal-detail-backdrop touch-only fixed inset-0 z-60 cursor-pointer border-0 bg-bg-2 p-0 opacity-82',
  // A sheet on a phone, a column at the desk. It docks ON the tab bar (72px plus the
  // safe area) rather than under it. `!` because .card in app.css is unlayered.
  detail:
    'cal-detail min-w-0 max-[1100px]:fixed! max-[1100px]:right-3 max-[1100px]:bottom-[calc(72px+env(safe-area-inset-bottom))] ' +
    'max-[1100px]:left-3 max-[1100px]:z-61 max-[1100px]:max-h-[calc(100dvh-var(--sp-7)-72px-env(safe-area-inset-bottom))] ' +
    'max-[1100px]:overflow-y-auto max-[1100px]:overscroll-contain max-[1100px]:pb-[calc(var(--sp-6)+env(safe-area-inset-bottom))]!',
  detailHead: 'grid grid-cols-[minmax(0,1fr)_44px] [align-items:start] gap-3',
  detailTitle: 'm-0 font-display text-[19px] font-semibold text-ink',
  close: `cal-detail-close ${TAP} ${FOCUS} grid h-11 min-h-11 w-11 min-w-11 place-items-center rounded-full border border-line-soft bg-surface-2 p-0 text-ink`,
  detailEmpty: 'mx-0 mt-3 mb-0 text-[13px] text-ink-2',
  detailList: 'mx-0 mt-4 mb-0 grid list-none gap-3 p-0',
  detailItem: 'cal-detail-item grid min-w-0 gap-0.5 pl-3 wrap-anywhere',
  detailEdge: { family: '[border-left:3px_solid_var(--cal-family)]', work: '[border-left:3px_solid_var(--cal-work)]' } as Record<CalendarFeedId, string>,
  detailTime: 'cal-detail-time font-display text-[12px] tracking-[.06em] text-ink-2',
  detailText: 'text-[15px] leading-[1.35] text-ink',
  detailWhere: 'cal-detail-where text-[12px] text-ink-2',
  keeperLink: `cal-keeper-link ${PLAIN_BUTTON} ${FOCUS} mt-6 min-h-11 w-full bg-surface-2 px-4 py-2 text-[13px] text-ink`,
};

/** How many chips a cell prints before it says "+N more" instead of growing. */
export const CELL_EVENT_LIMIT = 3;

export type CalendarViewMode = 'month' | 'week';
export type MonthCursor = { year: number; month: number };

export function noonUtc(day: string): Date {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, date ?? 1, 12));
}

export function dayKey(date: Date): string {
  const year = String(date.getUTCFullYear()).padStart(4, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(day: string, count: number): string {
  const date = noonUtc(day);
  date.setUTCDate(date.getUTCDate() + count);
  return dayKey(date);
}

export function monthTitle({ year, month }: MonthCursor): string {
  const name = MONTHS[month] ?? '';
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${year}`;
}

export function shiftMonth({ year, month }: MonthCursor, delta: number): MonthCursor {
  const moved = new Date(Date.UTC(year, month + delta, 1, 12));
  return { year: moved.getUTCFullYear(), month: moved.getUTCMonth() };
}

/**
 * Sunday-first, whole weeks, four to six rows — never a fixed six, so a month
 * that fits in five does not print an empty row. `from`/`to` are what the
 * range call asks the server for, so the grid and the fetch can never disagree.
 */
export function monthGrid(cursor: MonthCursor): {
  from: string;
  to: string;
  weeks: string[][];
} {
  const first = new Date(Date.UTC(cursor.year, cursor.month, 1, 12));
  const lead = first.getUTCDay();
  const daysInMonth = new Date(Date.UTC(cursor.year, cursor.month + 1, 0, 12)).getUTCDate();
  const rows = Math.ceil((lead + daysInMonth) / 7);
  const from = addDays(dayKey(first), -lead);
  const weeks: string[][] = [];
  for (let row = 0; row < rows; row += 1) {
    weeks.push(Array.from({ length: 7 }, (_, column) => addDays(from, row * 7 + column)));
  }
  const lastWeek = weeks[weeks.length - 1]!;
  return { from, to: lastWeek[6]!, weeks };
}

export function sundayOf(day: string): string {
  return addDays(day, -noonUtc(day).getUTCDay());
}

export function weekGrid(sunday: string): { from: string; to: string; days: string[] } {
  const days = Array.from({ length: 7 }, (_, index) => addDays(sunday, index));
  return { from: sunday, to: days[6]!, days };
}

export function weekTitle(sunday: string): string {
  const first = noonUtc(sunday);
  const last = noonUtc(addDays(sunday, 6));
  const shortDate = (date: Date) => date.toLocaleDateString('es', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const firstYear = first.getUTCFullYear();
  const lastYear = last.getUTCFullYear();

  if (firstYear !== lastYear) {
    return `${shortDate(first)}, ${firstYear} – ${shortDate(last)}, ${lastYear}`;
  }
  if (first.getUTCMonth() !== last.getUTCMonth()) {
    return `${shortDate(first)} – ${shortDate(last)}, ${firstYear}`;
  }
  return `${shortDate(first)} – ${last.getUTCDate()}, ${firstYear}`;
}

export function shiftWeek(sunday: string, delta: number): string {
  return addDays(sunday, 7 * delta);
}

export function fetchWindow(
  view: CalendarViewMode,
  cursor: MonthCursor,
  week: string,
): { from: string; to: string } {
  const grid = view === 'week' ? weekGrid(week) : monthGrid(cursor);
  return { from: grid.from, to: grid.to };
}

export const CALENDAR_VIEW_KEY = 'burrow.calendar.view';

function calendarViewStorage(): Pick<Storage, 'getItem' | 'setItem'> | undefined {
  try { return globalThis.localStorage; } catch { return undefined; }
}

export function readCalendarView(
  storage: Pick<Storage, 'getItem'> | undefined = calendarViewStorage(),
): CalendarViewMode {
  try { return storage?.getItem(CALENDAR_VIEW_KEY) === 'week' ? 'week' : 'month'; } catch { return 'month'; }
}

export function writeCalendarView(
  mode: CalendarViewMode,
  storage: Pick<Storage, 'setItem'> | undefined = calendarViewStorage(),
) {
  try { storage?.setItem(CALENDAR_VIEW_KEY, mode); } catch { /* The view still works in memory. */ }
}

/** The kept copy of the one range the wrapper reads for this window, or null (smooth pass CONTRACT.md §7.7). It
 *  sends nothing: `fetchWindow` only computes dates, and kept() runs the thunk in capture mode. */
function keptRange(view: CalendarViewMode, cursor: MonthCursor, week: string): CalendarRange | null {
  const span = fetchWindow(view, cursor, week);
  return kept(() => api.calendarRange(span.from, span.to)) ?? null;
}

export function monthOf(day: string): MonthCursor {
  const date = noonUtc(day);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() };
}

export function isInMonth(day: string, cursor: MonthCursor): boolean {
  const at = monthOf(day);
  return at.year === cursor.year && at.month === cursor.month;
}

/** The family's own today, in the house timezone the server named. */
export function todayIn(tz: string | null, now: Date = new Date()): string {
  try {
    if (tz) {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: tz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(now);
    }
  } catch {
    // An unknown zone is not worth a blank screen; fall through to local time.
  }
  const year = String(now.getFullYear()).padStart(4, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function sortEvents(events: CalendarEvent[]): CalendarEvent[] {
  return [...events].sort((left, right) => {
    if (left.all_day !== right.all_day) return left.all_day ? -1 : 1;
    const byStart = (left.start ?? '').localeCompare(right.start ?? '');
    if (byStart !== 0) return byStart;
    return left.title.localeCompare(right.title);
  });
}

/** One entry per day the event touches — that is what `days` is for. */
export function eventsByDay(events: CalendarEvent[]): Map<string, CalendarEvent[]> {
  const byDay = new Map<string, CalendarEvent[]>();
  for (const event of events) {
    for (const day of event.days) {
      const bucket = byDay.get(day);
      if (bucket) bucket.push(event);
      else byDay.set(day, [event]);
    }
  }
  for (const [day, bucket] of byDay) byDay.set(day, sortEvents(bucket));
  return byDay;
}

export function feedLabel(feeds: CalendarFeed[], id: CalendarFeedId): string {
  return feeds.find((feed) => feed.id === id)?.label ?? (id === 'family' ? 'Familia' : 'Trabajo');
}

/**
 * The house clock, not the device clock. `start_label` already arrives in
 * BURROW_TZ, so a sync time printed in the reader's own zone would be the one
 * time on the page that disagreed with every other one.
 */
export function clockLabel(iso: string, tz?: string | null): string {
  const at = new Date(iso);
  if (!Number.isFinite(at.getTime())) return iso;
  try {
    return at.toLocaleTimeString('es', {
      hour: 'numeric',
      minute: '2-digit',
      ...(tz ? { timeZone: tz } : {}),
    });
  } catch {
    return at.toLocaleTimeString('es', { hour: 'numeric', minute: '2-digit' });
  }
}

export function agoLabel(iso: string, now: Date): string {
  const at = new Date(iso);
  if (!Number.isFinite(at.getTime())) return 'hace un rato';
  const minutes = Math.floor((now.getTime() - at.getTime()) / 60_000);
  if (minutes < 1) return 'ahora mismo';
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `hace ${plural(hours, 'hora', 'horas')}`;
  return `hace ${plural(Math.floor(hours / 24), 'día', 'días')}`;
}

export type CalendarSync = {
  kind: 'none' | 'never' | 'stale' | 'fresh';
  text: string;
};

/**
 * Every render of this page says when it last synced, or that it never has.
 * Precedence is fixed: nothing connected wins over never-synced, which wins
 * over stale, which wins over fresh. A page that cannot reach the server at
 * all is "not connected yet" — calm, because that is the ordinary state of a
 * feature whose credentials have not been dropped in yet.
 */
export function calendarSync(input: {
  feeds: CalendarFeed[];
  synced_at: string | null;
  stale: boolean;
  reachable: boolean;
  now: Date;
  tz?: string | null;
}): CalendarSync {
  const live = input.feeds.filter((feed) => feed.state !== 'not_connected');
  if (!input.reachable || live.length === 0) {
    return { kind: 'none', text: 'El Calendario aún no está conectado' };
  }
  if (!input.synced_at) return { kind: 'never', text: 'aún no se sincroniza' };
  if (input.stale) {
    return {
      kind: 'stale',
      text: `última revisión ${clockLabel(input.synced_at, input.tz)} — puede estar desactualizado`,
    };
  }
  return { kind: 'fresh', text: `sincronizado ${agoLabel(input.synced_at, input.now)}` };
}

export function feedStateNote(feed: CalendarFeed): string | null {
  if (feed.state === 'paused') return 'en pausa';
  if (feed.state === 'disconnected') return 'desconectado — el Guardián puede reconectarlo';
  if (feed.state === 'not_connected') return 'aún no está conectado';
  if (feed.stale) return 'puede estar desactualizado';
  return null;
}

/** All-day first, then the clock. Never a rewritten or filtered title. */
export function eventTimeLabel(event: CalendarEvent): string {
  if (event.all_day) return 'Todo el día';
  if (!event.start_label) return 'En algún momento de hoy';
  return event.end_label ? `${event.start_label} – ${event.end_label}` : event.start_label;
}

/**
 * A chip lives inside the day-cell BUTTON, so every node here is phrasing
 * content — spans, never a list. On a phone the text collapses to the
 * accessibility tree and only the feed's dot is printed; the cell's own
 * aria-label still says how many events the day holds.
 */
function EventChip({ event, feeds }: { event: CalendarEvent; feeds: CalendarFeed[] }) {
  const label = event.feed === 'work' ? feedLabel(feeds, 'work') : null;
  return (
    <span className={`${CAL.chip} ${FEED_TEXT[event.feed]}`} data-feed={event.feed}>
      <span className={CAL.chipDot} aria-hidden="true" />
      <span className={CAL.chipText}>
        {event.all_day ? null : (
          <span className={CAL.chipTime}>{event.start_label ?? ''}</span>
        )}
        {label ? <span className={CAL.chipFeed}>{label} · </span> : null}
        {event.title}
      </span>
    </span>
  );
}

export function DayCell({
  day,
  cursor,
  today,
  selected,
  events,
  feeds,
  onOpen,
}: {
  day: string;
  cursor: MonthCursor;
  today: string;
  selected: string | null;
  events: CalendarEvent[];
  feeds: CalendarFeed[];
  onOpen: (day: string) => void;
}) {
  const outside = !isInMonth(day, cursor);
  const shown = events.length > CELL_EVENT_LIMIT
    ? events.slice(0, CELL_EVENT_LIMIT - 1)
    : events;
  const overflow = events.length - shown.length;
  const heading = LONG_DATE(noonUtc(day));
  return (
    <button
      className={`${CAL.cell} ${selected === day ? 'bg-surface-2' : outside ? 'bg-surface-3' : 'bg-surface'} ${outside ? 'text-ink-2' : 'text-ink'} ${day === today ? INSET_TODAY : INSET}`}
      type="button"
      data-cal-day={day}
      data-outside={outside ? 'true' : 'false'}
      data-today={day === today ? 'true' : 'false'}
      aria-pressed={selected === day}
      aria-label={`${heading}${day === today ? ' · hoy' : ''} — ${events.length === 0 ? 'nada' : plural(events.length, 'evento', 'eventos')}`}
      onClick={() => onOpen(day)}
    >
      <span className={`${CAL.cellDate} ${day === today ? 'rounded-full font-bold text-cal-today [outline:1px_solid_currentColor]' : `font-semibold ${outside ? 'text-ink-2' : 'text-ink'}`}`} aria-hidden="true">
        {noonUtc(day).getUTCDate()}
      </span>
      <span className={CAL.cellEvents}>
        {shown.map((event) => (
          <EventChip event={event} feeds={feeds} key={`${day}:${event.id}`} />
        ))}
      </span>
      {overflow > 0 ? <span className={CAL.cellMore}>+{overflow} más</span> : null}
    </button>
  );
}

export function CalendarLegend({ feeds }: { feeds: CalendarFeed[] }) {
  const rows: CalendarFeedId[] = ['family', 'work'];
  return (
    <ul className={CAL.legend}>
      {rows.map((id) => {
        const feed = feeds.find((row) => row.id === id) ?? null;
        const note = feed ? feedStateNote(feed) : 'aún no está conectado';
        return (
          <li className={CAL.legendRow} data-feed={id} key={id}>
            <span className={`${CAL.swatch} ${CAL.swatchFeed[id]}`} aria-hidden="true" />
            <span className={`${CAL.legendLabel} ${CAL.legendFeed[id]}`}>{feed?.label ?? (id === 'family' ? 'Familia' : 'Trabajo')}</span>
            {note ? <span className={CAL.legendNote}>{note}</span> : null}
          </li>
        );
      })}
    </ul>
  );
}

export function DayDetail({
  day,
  events,
  feeds,
  onClose,
}: {
  day: string;
  events: CalendarEvent[];
  feeds: CalendarFeed[];
  onClose: () => void;
}) {
  // On phone widths the detail is a fixed bottom sheet over the month. Without
  // this lock, a finger dragging the sheet scrolls the month BEHIND it (met on
  // real glass 2026-08-30) — the same trap the More sheet and Training already
  // guard with the shared helper. The desk side column scrolls with the page,
  // so the lock applies only where the sheet does.
  useEffect(() => {
    if (!window.matchMedia('(max-width: 1099px)').matches) return;
    const scrollY = window.scrollY;
    return lockBodyScroll(document.body, scrollY, (top) => window.scrollTo(0, top));
  }, []);
  return (
    <section
      className={`card ${CAL.detail}`}
      role="group"
      aria-label={`${LONG_DATE(noonUtc(day))} en El Calendario`}
      data-cal-detail={day}
    >
      <div className={CAL.detailHead}>
        <h2 className={CAL.detailTitle}>{LONG_DATE(noonUtc(day))}</h2>
        <button
          className={CAL.close}
          type="button"
          aria-label="Cerrar este día"
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </div>
      {events.length === 0 ? (
        <p className={CAL.detailEmpty}>No hay nada este día.</p>
      ) : (
        <ul className={CAL.detailList}>
          {events.map((event) => (
            <li className={`${CAL.detailItem} ${CAL.detailEdge[event.feed]}`} data-feed={event.feed} key={event.id}>
              <span className={CAL.detailTime}>{eventTimeLabel(event)}</span>
              <span className={CAL.detailText}>
                {event.feed === 'work' ? (
                  <span className={`cal-detail-feed ${FEED_TEXT.work}`}>{feedLabel(feeds, 'work')} · </span>
                ) : null}
                {event.title}
              </span>
              {event.location ? (
                <span className={CAL.detailWhere}>{event.location}</span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export type CalendarViewProps = {
  cursor: MonthCursor;
  today: string;
  selected: string | null;
  range: CalendarRange | null;
  reachable: boolean;
  now: Date;
  keeper: boolean;
  view?: CalendarViewMode;
  week?: string;
  onMonth: (delta: number) => void;
  onView?: (mode: CalendarViewMode) => void;
  onWeek?: (delta: number) => void;
  onToday?: () => void;
  onOpenDay: (day: string) => void;
  onCloseDay: () => void;
  onKeeper: () => void;
};

export function CalendarView({
  cursor,
  today,
  selected,
  range,
  reachable,
  now,
  keeper,
  view = 'month',
  week = sundayOf(today),
  onMonth,
  onView = () => undefined,
  onWeek = () => undefined,
  onToday = () => undefined,
  onOpenDay,
  onCloseDay,
  onKeeper,
}: CalendarViewProps) {
  const feeds = range?.feeds ?? [];
  const grid = monthGrid(cursor);
  const sevenDays = weekGrid(week);
  const byDay = eventsByDay(range?.events ?? []);
  const sync = calendarSync({
    feeds,
    synced_at: range?.synced_at ?? null,
    stale: range?.stale ?? true,
    reachable,
    now,
    tz: range?.tz ?? null,
  });

  return (
    <main className={CAL.page}>
      <Masthead title="El Calendario" sub={sync.text} />
      <div className={CAL.stack}>
        <CalendarLegend feeds={feeds} />

        {sync.kind === 'none' ? (
          <p className={CAL.quiet} role="status" data-cal-state="not-connected">
            El Calendario aún no está conectado. Cuando el Guardián agregue las
            credenciales de Google, los meses de familia y trabajo aparecerán aquí solos.
          </p>
        ) : null}

        <div className={CAL.viewbar}>
          <div className={CAL.viewtoggle} role="group" aria-label="Vista">
            <button
              className={`${CAL.view} ${view === 'month' ? CAL.viewOn : CAL.viewOff}`}
              type="button"
              data-view="month"
              aria-pressed={view === 'month'}
              onClick={() => onView('month')}
            >
              Mes
            </button>
            <button
              className={`${CAL.view} ${view === 'week' ? CAL.viewOn : CAL.viewOff}`}
              type="button"
              data-view="week"
              aria-pressed={view === 'week'}
              onClick={() => onView('week')}
            >
              Semana
            </button>
          </div>
          <button
            className={CAL.todayBtn}
            type="button"
            aria-label="Ir a hoy"
            onClick={onToday}
          >
            Hoy
          </button>
        </div>

        {view === 'month' ? (
          <div className={CAL.monthbar}>
            <button
              className={CAL.step}
              type="button"
              data-cal-step="prev"
              aria-label="El mes anterior"
              onClick={() => onMonth(-1)}
            >
              ‹
            </button>
            <h2 className={CAL.monthTitle}>{monthTitle(cursor)}</h2>
            <button
              className={CAL.step}
              type="button"
              data-cal-step="next"
              aria-label="El mes siguiente"
              onClick={() => onMonth(1)}
            >
              ›
            </button>
          </div>
        ) : (
          <div className={CAL.monthbar}>
            <button
              className={CAL.step}
              type="button"
              data-cal-step="prev"
              aria-label="La semana anterior"
              onClick={() => onWeek(-1)}
            >
              ‹
            </button>
            <h2 className={CAL.monthTitle}>{weekTitle(week)}</h2>
            <button
              className={CAL.step}
              type="button"
              data-cal-step="next"
              aria-label="La semana siguiente"
              onClick={() => onWeek(1)}
            >
              ›
            </button>
          </div>
        )}

        <div className={`${CAL.body} ${selected ? CAL.bodyOpen : ''}`} data-open={selected ? 'true' : 'false'}>
          {view === 'month' ? (
            <div className={CAL.gridWrap}>
              <div className={CAL.weekdays} aria-hidden="true">
                {WEEKDAYS.map((name) => (
                  <span className={CAL.weekday} key={name}>{name}</span>
                ))}
              </div>
              <div className={CAL.grid}>
                {grid.weeks.map((monthWeek) => (
                  <div className={CAL.week} key={monthWeek[0]}>
                    {monthWeek.map((day) => (
                      <div className={CAL.slot} key={day}>
                        <DayCell
                          day={day}
                          cursor={cursor}
                          today={today}
                          selected={selected}
                          events={byDay.get(day) ?? []}
                          feeds={feeds}
                          onOpen={onOpenDay}
                        />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className={CAL.wk} data-cal-week={week}>
              {sevenDays.days.map((day) => {
                const events = byDay.get(day) ?? [];
                const allDay = events.filter((event) => event.all_day);
                const timed = events.filter((event) => !event.all_day);
                const heading = LONG_DATE(noonUtc(day));
                return (
                  <button
                    className={`${CAL.wkDay} ${selected === day ? 'bg-surface-2' : 'bg-surface'} ${day === today ? INSET_TODAY : INSET}`}
                    type="button"
                    data-cal-day={day}
                    data-today={day === today ? 'true' : 'false'}
                    aria-pressed={selected === day}
                    aria-label={`${heading}${day === today ? ' · hoy' : ''} — ${events.length === 0 ? 'nada' : plural(events.length, 'evento', 'eventos')}`}
                    onClick={() => onOpenDay(day)}
                    key={day}
                  >
                    <span className={`${CAL.wkHead} ${day === today ? 'font-bold text-cal-today underline underline-offset-[.25em]' : 'font-semibold text-ink'}`}>{SHORT_DATE(noonUtc(day))}</span>
                    <span className={CAL.wkList}>
                      {allDay.map((event) => (
                        <span className={`${CAL.wkChip} ${FEED_TEXT[event.feed]}`} data-feed={event.feed} key={event.id}>
                          {event.title}
                        </span>
                      ))}
                    </span>
                    <span className={CAL.wkList}>
                      {timed.map((event) => (
                        <span className={`${CAL.wkChip} ${FEED_TEXT[event.feed]}`} data-feed={event.feed} key={event.id}>
                          <span className={CAL.wkTime}>{event.start_label ?? ''}</span>
                          {event.title}
                        </span>
                      ))}
                    </span>
                    {events.length === 0 ? <span className={CAL.wkEmpty}>—</span> : null}
                  </button>
                );
              })}
            </div>
          )}

          {selected ? (
            <>
              <button
                className={CAL.backdrop}
                type="button"
                tabIndex={-1}
                aria-label="Cerrar este día"
                onClick={onCloseDay}
              />
              <DayDetail
                day={selected}
                events={byDay.get(selected) ?? []}
                feeds={feeds}
                onClose={onCloseDay}
              />
            </>
          ) : null}
        </div>

        {keeper ? (
          <button className={CAL.keeperLink} type="button" onClick={onKeeper}>
            Abrir el escritorio del Guardián del calendario
          </button>
        ) : null}
      </div>
    </main>
  );
}

export function Calendar({ me, go }: { me: Person; go: (href: string) => void }) {
  const [cursor, setCursor] = useState<MonthCursor>(() => monthOf(todayIn(null)));
  const [view, setView] = useState<CalendarViewMode>(() => readCalendarView());
  const [week, setWeek] = useState(() => sundayOf(todayIn(null)));
  const [range, setRange] = useState<CalendarRange | null>(() => keptRange(view, cursor, week));
  const [reachable, setReachable] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const correctedWeekToHouseTime = useRef(false);
  const fetchRange = useMemo(
    () => fetchWindow(view, cursor, week),
    [view, cursor.year, cursor.month, week],
  );
  const today = todayIn(range?.tz ?? null);

  useEffect(() => {
    let live = true;
    api.calendarRange(fetchRange.from, fetchRange.to)
      .then((next) => {
        if (!live) return;
        setRange(next);
        setReachable(true);
        if (!correctedWeekToHouseTime.current) {
          correctedWeekToHouseTime.current = true;
          setWeek(sundayOf(todayIn(next.tz)));
        }
      })
      .catch((error: unknown) => {
        // 404 while the server side is still being wired, a dropped
        // connection, a refused feed — all of them read the same to the
        // family: the Calendar is not connected yet. Never a crash.
        if (!live) return;
        // A copy of this same window stays on screen when the re-read failed; the shell's line says it is an earlier
        // copy (ISC-36). A refused re-read (401/403) takes it down (ruling iv, ISC-94).
        if (!isRefusal(error) && range !== null && range.from === fetchRange.from && range.to === fetchRange.to) return;
        setRange(null);
        setReachable(false);
      });
    return () => { live = false; };
  }, [fetchRange.from, fetchRange.to]);

  useEffect(() => {
    if (!selected) return;
    // Read at event time; the handler closes over nothing mutable.
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  return (
    <CalendarView
      cursor={cursor}
      today={today}
      selected={selected}
      range={range}
      reachable={reachable}
      now={new Date()}
      keeper={me.role === 'admin'}
      view={view}
      week={week}
      onMonth={(delta) => {
        setSelected(null);
        setCursor((current) => shiftMonth(current, delta));
      }}
      onView={(mode) => {
        writeCalendarView(mode);
        setSelected(null);
        setView(mode);
        if (mode === view) return;
        if (mode === 'week') {
          const firstOfCursor = dayKey(new Date(Date.UTC(cursor.year, cursor.month, 1, 12)));
          setWeek(sundayOf(isInMonth(today, cursor) ? today : firstOfCursor));
        } else {
          setCursor(monthOf(week));
        }
      }}
      onWeek={(delta) => {
        setSelected(null);
        setWeek((current) => shiftWeek(current, delta));
      }}
      onToday={() => {
        const houseToday = todayIn(range?.tz ?? null);
        setSelected(null);
        if (view === 'month') setCursor(monthOf(houseToday));
        else setWeek(sundayOf(houseToday));
      }}
      onOpenDay={(day) => setSelected((current) => (current === day ? null : day))}
      onCloseDay={() => setSelected(null)}
      onKeeper={() => go('/calendar/keeper')}
    />
  );
}
