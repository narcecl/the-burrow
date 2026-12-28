import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type {
  CalendarDayView,
  CalendarEvent,
  CalendarFeed,
  CalendarPill,
  CopyworkPanelAssignment,
  DevotionsPanelBlock,
  DevotionsWidget,
  SchoolWidget,
} from '../client/src/api.ts';
import { readdirSync } from 'node:fs';
import {
  CalendarDayBody,
  CalendarPanelSection,
  CalendarPillLine,
  EVENT,
  EVENTS,
  PILL,
  PILL_INK,
  QUIET,
  SYNC,
  WALL_PANEL,
  calendarDayEvents,
  calendarFeedLabel,
  calendarIsConnected,
  calendarSyncLine,
} from '../client/src/screens/CalendarToday.tsx';
import { HomeHouse, HomeUpNext, HomeYoursToday } from '../client/src/screens/Home.tsx';
import { planDay } from '../client/src/home-plan.ts';
import { BreadPanelSection, QuillPanelRows } from '../client/src/screens/Panel.tsx';
import { HOME_HROW, HOME_HV } from '../client/src/screens/home-styles.ts';

const ROOT = join(import.meta.dir, '..');

function source(path: string): string {
  return readFileSync(join(ROOT, path), 'utf8');
}

const NOOP = () => undefined;

/** The moment the fixtures pretend it is, and the moment they last synced. */
const NOW = new Date('2026-08-29T19:44:00.000Z');
const SYNCED_AT = '2026-08-29T19:40:00.000Z';

/**
 * The component prints the browser's own local clock. This formatter is built
 * from a different API surface (explicit locale, explicit resolved zone) so it
 * is not simply the implementation copied into the assertion, and it stays
 * correct in a CI container running UTC.
 */
const LOCAL_CLOCK = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
});

const CONNECTED_FEEDS: CalendarFeed[] = [
  {
    id: 'family',
    label: 'Family',
    person: null,
    state: 'connected',
    account_email: 'burrow@example.com',
    last_synced_at: SYNCED_AT,
    last_error: null,
    stale: false,
  },
  {
    id: 'work',
    label: 'Dad · work',
    person: { id: 'usr_alex', name: 'Alex' },
    state: 'connected',
    account_email: 'alex@example.com',
    last_synced_at: SYNCED_AT,
    last_error: null,
    stale: false,
  },
];

const UNCONNECTED_FEEDS: CalendarFeed[] = CONNECTED_FEEDS.map((feed) => ({
  ...feed,
  state: 'not_connected',
  account_email: null,
  last_synced_at: null,
  last_error: null,
  stale: true,
}));

const ALL_DAY: CalendarEvent = {
  id: 'family:allday',
  feed: 'family',
  title: 'Nora turns nine',
  location: null,
  all_day: true,
  start: null,
  end: null,
  start_date: '2026-08-29',
  end_date: '2026-08-30',
  days: ['2026-08-29'],
  start_label: null,
  end_label: null,
};

const FAMILY_TIMED: CalendarEvent = {
  id: 'family:soccer',
  feed: 'family',
  title: 'Soccer practice',
  location: 'The park',
  all_day: false,
  start: '2026-08-29T22:00:00.000Z',
  end: '2026-08-29T23:00:00.000Z',
  start_date: null,
  end_date: null,
  days: ['2026-08-29'],
  start_label: '5:00 PM',
  end_label: '6:00 PM',
};

const WORK_TIMED: CalendarEvent = {
  id: 'work:sponsor',
  feed: 'work',
  title: 'ThreatLocker sync',
  location: null,
  all_day: false,
  start: '2026-08-29T19:00:00.000Z',
  end: '2026-08-29T20:00:00.000Z',
  start_date: null,
  end_date: null,
  days: ['2026-08-29'],
  start_label: '2:00 PM',
  end_label: '3:00 PM',
};

const BUSY: CalendarPill = {
  kind: 'busy',
  label: 'Dad',
  until: '2026-08-29T20:00:00.000Z',
  until_label: '3:00 PM',
  text: 'Dad is busy until 3:00 PM',
};

const FREE: CalendarPill = {
  kind: 'free',
  label: 'Dad',
  until: null,
  until_label: null,
  text: 'Dad is free',
};

const UNKNOWN: CalendarPill = {
  kind: 'unknown',
  label: 'Dad',
  until: null,
  until_label: null,
  text: 'Not sure about Dad — last checked 9:40 AM',
};

/** The events arrive out of order on purpose: the surface must still lead all-day. */
const DAY: CalendarDayView = {
  date: '2026-08-29',
  events: [WORK_TIMED, FAMILY_TIMED, ALL_DAY],
  pill: BUSY,
  synced_at: SYNCED_AT,
  stale: false,
  feeds: CONNECTED_FEEDS,
};

const EMPTY_CONNECTED: CalendarDayView = {
  ...DAY,
  events: [],
  pill: FREE,
};

const NOT_CONNECTED: CalendarDayView = {
  date: '2026-08-29',
  events: [],
  pill: UNKNOWN,
  synced_at: null,
  stale: true,
  feeds: UNCONNECTED_FEEDS,
};

/** The Calendar's Today row in the home page's house card (the 2026-09-26 redesign). */
function homeHtml(view: CalendarDayView | null, now: Date = NOW): string {
  return renderToStaticMarkup(
    createElement(HomeHouse, { calendar: view, telly: null, tellyHref: '/telly', go: NOOP, now }),
  );
}

function panelHtml(block: CalendarDayView | null, now: Date = NOW): string {
  return renderToStaticMarkup(
    createElement(CalendarPanelSection, { block, now }),
  );
}

const BREAD_WIDGET: DevotionsWidget = {
  plan: 'A Proverb a Day',
  display: 'Proverbs 3',
  day: 3,
  of: 31,
  read: false,
  finished: false,
};

const SCHOOL_WIDGET: SchoolWidget = {
  enabled: true,
  admin: false,
  latest_grade: null,
};

const QUILL_ASSIGNMENT: CopyworkPanelAssignment = {
  id: 'cw_1',
  user_id: 'usr_leo',
  name: 'Leo',
  glyph: 'A',
  reps_done: 1,
  reps_assigned: 3,
};

const BREAD_PANEL_BLOCK: DevotionsPanelBlock = {
  plan: 'A Proverb a Day',
  day: 3,
  of: 31,
  display: 'Proverbs 3',
  question: 'What did you notice?',
  faces: [],
  paused: false,
};

describe('The Calendar · today on the home screen, the pill, and the kitchen panel', () => {
  test("the house card's Today row leads with the pill, then all-day before timed, in the two feed inks", () => {
    const html = homeHtml(DAY);

    expect(html.length).toBeGreaterThan(0);
    expect(html).toContain('data-href="/calendar"');
    expect(html).toMatch(/<span class="home-hk [^"]*">Hoy<\/span>/);
    expect(html).not.toContain('🗓');

    // The pill's sentence is the server's, rendered verbatim and marked by kind.
    expect(html).toContain('Dad is busy until 3:00 PM');
    expect(html).toContain('data-cal-pill="busy"');
    expect(html).toContain('class="cal-pill cal-pill-card ');

    // All three of today's events, all-day first even though it arrived last.
    expect(html).toContain('Nora turns nine');
    expect(html).toContain('Soccer practice');
    expect(html).toContain('ThreatLocker sync');
    expect(html.indexOf('Nora turns nine')).toBeLessThan(html.indexOf('ThreatLocker sync'));
    expect(html.indexOf('Nora turns nine')).toBeLessThan(html.indexOf('Soccer practice'));
    expect(html.indexOf('ThreatLocker sync')).toBeLessThan(html.indexOf('Soccer practice'));

    // Feed ink is carried on the element, and only the work event names its feed.
    expect(html).toContain('data-cal-feed="family"');
    expect(html).toContain('data-cal-feed="work"');
    expect(html.match(/data-cal-feed="family"/g) ?? []).toHaveLength(2);
    expect(html.match(/data-cal-feed="work"/g) ?? []).toHaveLength(1);
    expect(html).toContain('Dad · work');
    expect(html.match(/cal-feed-label/g) ?? []).toHaveLength(1);

    // Clock labels are the server's; an all-day event says so instead.
    expect(html).toContain('>2:00 PM<');
    expect(html).toContain('>5:00 PM<');
    expect(html).toContain('>todo el día<');

    // A timed event with no clock label makes no claim about when it is —
    // it never borrows "all day" from the events that really are.
    const unlabelled = homeHtml({
      ...DAY,
      events: [{ ...FAMILY_TIMED, start_label: null }],
    });
    expect(unlabelled).toContain('Soccer practice');
    expect(unlabelled).not.toContain('all day');
    expect(unlabelled).not.toContain('cal-when');

    // A read-only mirror: nothing on this row is a control of its own.
    expect(html).not.toContain('<input');
    expect(html).not.toContain('type="checkbox"');
    expect(html.match(/<button/g) ?? []).toHaveLength(1);
  });

  test('the pill renders busy, free and unknown from the same server sentence', () => {
    for (const pill of [BUSY, FREE, UNKNOWN] as const) {
      const card = renderToStaticMarkup(
        createElement(CalendarPillLine, { pill, surface: 'card' }),
      );
      const ground = renderToStaticMarkup(
        createElement(CalendarPillLine, { pill, surface: 'ground' }),
      );

      expect(card).toContain(`data-cal-pill="${pill.kind}"`);
      expect(ground).toContain(`data-cal-pill="${pill.kind}"`);
      expect(card).toContain('cal-pill-card');
      expect(ground).toContain('cal-pill-ground');
      // Verbatim: the surface never rewords, abbreviates, or re-punctuates it.
      expect(card).toContain(pill.text.replace(/&/g, '&amp;'));
      expect(ground).toContain(pill.text.replace(/&/g, '&amp;'));
    }

    const busy = homeHtml({ ...EMPTY_CONNECTED, pill: BUSY });
    const free = homeHtml(EMPTY_CONNECTED);
    const unknown = homeHtml({ ...EMPTY_CONNECTED, pill: UNKNOWN });

    expect(busy).toContain('Dad is busy until 3:00 PM');
    expect(free).toContain('Dad is free');
    expect(unknown).toContain('Not sure about Dad');
    expect(busy).toContain('data-cal-pill="busy"');
    expect(free).toContain('data-cal-pill="free"');
    expect(unknown).toContain('data-cal-pill="unknown"');
  });

  test('connected-and-empty, not-connected, and absent are three different silences', () => {
    const empty = homeHtml(EMPTY_CONNECTED);
    const unconnected = homeHtml(NOT_CONNECTED);
    const absent = homeHtml(null);

    // Connected with nothing on it still says whether Dad is free.
    expect(empty).toContain('No hay nada en el calendario hoy');
    expect(empty).toContain('Dad is free');
    expect(empty).not.toContain("The Calendar isn't connected yet");

    // Nobody has wired a feed: one quiet line, no pill, no list, no alarm.
    expect(unconnected).toContain('El Calendario aún no está conectado');
    expect(unconnected).toContain('data-cal-state="not_connected"');
    expect(unconnected).not.toContain('Nothing on the calendar today');
    expect(unconnected).not.toContain('data-cal-pill=');
    expect(unconnected).not.toContain('role="alert"');
    expect(unconnected).not.toMatch(/error|failed|problem|could not/i);

    // No payload at all: no row.
    expect(absent).toBe('');

    expect(calendarIsConnected(CONNECTED_FEEDS)).toBe(true);
    expect(calendarIsConnected(UNCONNECTED_FEEDS)).toBe(false);
    expect(calendarIsConnected([])).toBe(false);
    expect(
      calendarIsConnected([{ ...UNCONNECTED_FEEDS[0]!, state: 'paused' }]),
    ).toBe(true);
    expect(
      calendarIsConnected([{ ...UNCONNECTED_FEEDS[0]!, state: 'disconnected' }]),
    ).toBe(true);
  });

  test('stale data never wears a live face', () => {
    const fresh = homeHtml(DAY);
    const stale = homeHtml({ ...DAY, stale: true });
    const never = homeHtml({ ...DAY, synced_at: null, stale: true });
    const expectedClock = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(SYNCED_AT));

    expect(fresh).toContain('sincronizado hace 4 min');
    expect(fresh).toContain('data-cal-stale="false"');

    expect(stale).toContain(`última revisión ${expectedClock}`);
    expect(stale).toContain('data-cal-stale="true"');
    expect(stale).not.toContain('hace');
    expect(stale).not.toContain('sincronizado');
    expect(expectedClock).toMatch(/^\d{1,2}:\d{2}$/);

    expect(never).toContain('nunca se ha sincronizado');
    expect(never).not.toContain('última revisión');
    expect(never).not.toContain('hace');

    // The clock is read from synced_at, not printed from a constant.
    const other = '2026-08-29T17:05:00.000Z';
    const otherClock = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(other));
    expect(otherClock).not.toBe(expectedClock);
    expect(homeHtml({ ...DAY, synced_at: other, stale: true })).toContain(
      `última revisión ${otherClock}`,
    );

    expect(calendarSyncLine({ synced_at: null, stale: false })).toBe('nunca se ha sincronizado');
    expect(calendarSyncLine({ synced_at: 'not a date', stale: false })).toBe('nunca se ha sincronizado');
    expect(calendarSyncLine({ synced_at: SYNCED_AT, stale: false }, NOW)).toBe(
      'sincronizado hace 4 min',
    );
    expect(
      calendarSyncLine({ synced_at: SYNCED_AT, stale: false }, new Date(SYNCED_AT)),
    ).toBe('sincronizado ahora mismo');
    expect(calendarSyncLine({ synced_at: SYNCED_AT, stale: true }, NOW)).toBe(
      `última revisión ${expectedClock}`,
    );
    // A clock that has run backwards is not a reason to claim the future.
    expect(
      calendarSyncLine({ synced_at: SYNCED_AT, stale: false }, new Date('2026-08-29T19:00:00.000Z')),
    ).toBe('sincronizado ahora mismo');
  });

  test('the wall shows the same day, headed by the pill, and nothing when there is no block', () => {
    const wall = panelHtml(DAY);
    const emptyWall = panelHtml(EMPTY_CONNECTED);
    const unconnectedWall = panelHtml(NOT_CONNECTED);

    expect(wall.length).toBeGreaterThan(0);
    expect(wall).toContain(`<section class="${WALL_PANEL}" aria-label="El Calendario">`);
    expect(wall).toContain('cal-pill cal-pill-ground');
    expect(wall).toContain('Dad is busy until 3:00 PM');
    expect(wall).toContain('Nora turns nine');
    expect(wall).toContain('ThreatLocker sync');
    expect(wall).toContain('Dad · work');
    expect(wall).toContain('sincronizado hace 4 min');
    // The pill is the headline: it precedes every event on the wall.
    expect(wall.indexOf('Dad is busy until 3:00 PM')).toBeLessThan(
      wall.indexOf('Nora turns nine'),
    );
    // Display only. The wall has no login, so it gains no control.
    expect(wall).not.toContain('<button');
    expect(wall).not.toContain('<input');
    expect(wall).not.toContain('data-href');

    expect(emptyWall).toContain('No hay nada en el calendario hoy');
    expect(emptyWall).toContain('Dad is free');
    expect(unconnectedWall).toContain('El Calendario aún no está conectado');
    expect(unconnectedWall).not.toContain('data-cal-pill=');

    expect(panelHtml(null)).toBe('');
  });

  test('an absent calendar payload leaves every other home line and panel section byte-identical', () => {
    const homeFor = (calendar: CalendarDayView | undefined) => {
      // NOW is a Saturday; the plan reads a school day so the narration line
      // (asked Monday to Friday only) is one of the "other lines" compared here.
      const plan = planDay({
        role: 'member',
        userId: 'usr_leo',
        widgets: { devotions: BREAD_WIDGET, school: SCHOOL_WIDGET, ...(calendar ? { calendar } : {}) },
        school: null,
        now: new Date(2026, 7, 28, 14, 44),
      });
      return renderToStaticMarkup(
        createElement(
          Fragment,
          null,
          createElement(HomeUpNext, { key: 'next', plan, go: NOOP }),
          createElement(HomeYoursToday, { key: 'today', plan, go: NOOP }),
          createElement(HomeHouse, {
            key: 'house', calendar: calendar ?? null, telly: null, tellyHref: '/telly', go: NOOP, now: NOW,
          }),
        ),
      );
    };
    const homeWithout = homeFor(undefined);
    const homeWithAbsentCalendar = renderToStaticMarkup(
      createElement(
        Fragment,
        null,
        createElement(HomeHouse, {
          key: 'calendar', calendar: null, telly: null, tellyHref: '/telly', go: NOOP, now: NOW,
        }),
      ),
    ) + homeWithout;

    const otherPanelSections = [
      createElement(QuillPanelRows, {
        key: 'quill',
        assignments: [QUILL_ASSIGNMENT],
      }),
      createElement(BreadPanelSection, {
        key: 'bread',
        bread: BREAD_PANEL_BLOCK,
      }),
    ];
    const panelWithout = renderToStaticMarkup(
      createElement(Fragment, null, ...otherPanelSections),
    );
    const panelWithAbsentCalendar = renderToStaticMarkup(
      createElement(
        Fragment,
        null,
        createElement(CalendarPanelSection, {
          key: 'calendar',
          block: null,
          now: NOW,
        }),
        ...otherPanelSections,
      ),
    );

    expect(homeWithout.length).toBeGreaterThan(0);
    expect(panelWithout.length).toBeGreaterThan(0);
    expect(homeWithout).toContain('Leer Proverbs 3');
    expect(homeWithout).toContain('Narración');
    expect(homeWithout).not.toContain('data-href="/calendar"');
    // With the calendar present the other lines are untouched; the day is added after them.
    const withCalendar = homeFor(DAY);
    expect(withCalendar.startsWith(homeWithout)).toBe(true);
    expect(withCalendar.slice(homeWithout.length)).toContain('data-href="/calendar"');
    expect(panelWithout).toContain('La Pluma');
    expect(panelWithout).toContain('Pan de hoy');
    expect(homeWithAbsentCalendar).toBe(homeWithout);
    expect(panelWithAbsentCalendar).toBe(panelWithout);
  });

  test('the one Home tree and the Panel read the payload by name', () => {
    const homeSource = source('client/src/screens/Home.tsx');
    // The 1920x1080 wall (run ISA burrow-wall-command-center): the home board's
    // Today card and THE DAY's calendar both read the shell's one /api/panel answer.
    const panelSource = source('client/src/wall/views/WallDay.tsx');
    const homeBoardSource = source('client/src/wall/home/HomeBoard.tsx');
    const todayCardSource = source('client/src/wall/home/TodayCard.tsx');
    const readerSource = source('client/src/wall/home/reader.ts');
    const componentSource = source('client/src/screens/CalendarToday.tsx');
    const apiSource = source('client/src/api.ts');

    expect(homeSource.length).toBeGreaterThan(0);
    expect(panelSource.length).toBeGreaterThan(0);
    expect(componentSource.length).toBeGreaterThan(0);

    // The contract, untouched, is what both surfaces read.
    expect(apiSource).toContain('calendar?: CalendarDayView;');

    // One responsive tree since 2026-09-26: the day is the first row of the
    // house card, drawn by the same body the wall uses.
    expect(homeSource.match(/calendar=\{widgets\.calendar \?\? null\}/g) ?? []).toHaveLength(1);
    expect(homeSource.match(/<CalendarDayBody view=\{calendar\} surface="card"/g) ?? []).toHaveLength(1);
    expect(homeSource.indexOf('<CalendarDayBody')).toBeLessThan(homeSource.indexOf('<PensieveHomeRow'));
    expect(homeSource).not.toContain('Rooms</span>');

    expect(panelSource.match(/<CalendarPanelSection\b/g) ?? []).toHaveLength(1);
    expect(panelSource).toContain('<CalendarPanelSection block={blocks.calendar} now={now} />');
    expect(homeBoardSource).toContain('<TodayCard calendar={blocks?.calendar} now={now} />');
    // It refreshes on the panel's existing minute cadence, not a second timer:
    // the shell's reader is the only one that reads /api/panel.
    expect(readerSource).toContain('export const PANEL_POLL_MS = 45_000;');
    expect(todayCardSource).not.toMatch(/setInterval\(|\bapi\.(?!ts')|fetch\(/);
    // THE DAY's one timer is the grocery list's own read, never the calendar's.
    expect(panelSource.match(/setInterval\(/g) ?? []).toHaveLength(1);
    // Since the list's reads became ordered (an old read never replaces what an add showed),
    // the timer calls the list's own poll, and that list reads the grocery state and nothing else.
    expect(panelSource).toMatch(/read: api\.panelGroceryState,[\s\S]*?window\.setInterval\(\(\) => void list\.poll\(\), 60_000\)/);
    expect(panelSource).not.toMatch(/api\.(panelCalendar|calendar)\w*\(/);

    // The stylesheet is owned by this component, not by App.tsx.
    // The block is styled by utilities in this component; it has no stylesheet of its own.
    expect(componentSource).not.toContain(".css'");
  });

  test('both ink scales, the feed tokens, and no colour literals', () => {
    // The house card that holds the day paints cream and sets card ink (home-styles.ts).
    expect(HOME_HROW.split(' ')).toContain('text-ink');
    const componentSource = source('client/src/screens/CalendarToday.tsx');

    // Cream-card ink and jewel-ground ink: neither scale is used alone.
    const card = [QUIET.card, SYNC.card, ...Object.values(PILL_INK.card)].join(' ');
    const ground = [QUIET.ground, SYNC.ground, ...Object.values(PILL_INK.ground)].join(' ');
    expect(card).toContain('text-ink-2');
    expect(card).not.toContain('text-on-');
    expect(ground).toContain('text-on-bg-2');
    expect(ground).toContain('text-on-bg-3');
    expect(ground).not.toContain('text-ink');

    expect(componentSource).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
    expect(componentSource).not.toMatch(/\btransition(-colors|-all)?\b/);
    expect(componentSource).not.toContain('text-ink-3');

    // The busy pill is the largest line either surface prints, so it takes the
    // contrast-corrected feed token, never raw --accent (4.10:1 under Halloween).
    expect(PILL_INK.card.busy).toBe('text-[var(--cal-work,var(--accent))]');
    expect(PILL_INK.ground.busy).toBe('text-[var(--on-cal-work,var(--on-accent))]');
  });

  test('neither surface can push a 320px page sideways, and the pill stays the largest type', () => {
    // The day's row is a house-card row on home (home-styles.ts): 44px floor.
    const row = HOME_HROW.split(' ');
    expect(row).toContain('min-h-11');
    expect(row).toContain('text-[15px]');
    expect(row).toContain('touch-manipulation');
    expect(row).toContain('w-full');
    expect(HOME_HV).toContain('min-w-0');
    expect(HOME_HV).toContain('wrap-anywhere');

    for (const surface of ['card', 'ground'] as const) {
      for (const classes of [PILL[surface], EVENT[surface], QUIET[surface], SYNC[surface]]) {
        expect(classes).toContain('min-w-0');
        expect(classes).toContain('wrap-anywhere');
        expect(classes).not.toMatch(/(^| )w-\[\d+px\]/);
      }
      expect(EVENT[surface]).toContain('flex-wrap');
    }
    expect(EVENTS).toContain('min-w-0');

    const size = (classes: string, prefix = '') =>
      Number(classes.split(' ').find((name) => name.startsWith(`${prefix}text-[`) && name.endsWith('px]'))!.match(/(\d+)px/)![1]);
    expect(size(PILL.card)).toBeGreaterThanOrEqual(18);
    expect(size(PILL.ground)).toBeGreaterThanOrEqual(36);
    expect(size(PILL.card, 'max-[431px]:')).toBeGreaterThanOrEqual(18);
    expect(size(PILL.card)).toBeGreaterThan(size(EVENT.card));
    expect(size(PILL.ground)).toBeGreaterThan(size(EVENT.ground));
  });

  test('no stylesheet can repaint the day on the cream house card', () => {
    // 2026-09-26: a bare `.cal-quiet { color: var(--on-bg-2) }` in calendar.css
    // (the Calendar screen, on the ground) painted the home card's line in ground
    // gold on cream. A legacy rule beats any utility, so no sheet may style a
    // class the day body emits on a card except under its own ancestor.
    const emitted = new Set<string>();
    for (const view of [DAY, EMPTY_CONNECTED, NOT_CONNECTED, { ...DAY, stale: true }]) {
      const html = renderToStaticMarkup(createElement(CalendarDayBody, { view, surface: 'card', now: NOW }));
      for (const [, list] of html.matchAll(/class="([^"]*)"/g)) {
        for (const name of list!.split(/\s+/)) if (name.startsWith('cal-')) emitted.add(name);
      }
    }
    expect([...emitted].sort()).toEqual(expect.arrayContaining([
      'cal-empty', 'cal-empty-card', 'cal-event', 'cal-event-card', 'cal-events', 'cal-feed-label',
      'cal-pill', 'cal-pill-card', 'cal-quiet', 'cal-quiet-card', 'cal-sync', 'cal-sync-card', 'cal-title', 'cal-when',
    ]));

    const sheets = readdirSync(join(ROOT, 'client/src'))
      .filter((name) => name.endsWith('.css'))
      .map((name) => ({ name, css: source(`client/src/${name}`).replace(/\/\*[^]*?\*\//g, '') }));
    expect(sheets.length).toBeGreaterThan(8);
    const bare: string[] = [];
    for (const { name, css } of sheets) {
      for (const [, selectors] of css.matchAll(/([^{}]+)\{[^{}]*\}/g)) {
        for (const selector of selectors!.split(',').map((part) => part.trim())) {
          if (!selector || selector.startsWith('@')) continue;
          // A bare compound selector: no descendant or child scope in front of it.
          if (/[\s>+~]/.test(selector)) continue;
          const classes = [...selector.matchAll(/\.([\w-]+)/g)].map((m) => m[1]!);
          if (classes.some((cls) => emitted.has(cls))) bare.push(`${name}: ${selector}`);
        }
      }
    }
    expect(bare).toEqual([]);
  });

  test('the ordering and label helpers are stable on their own', () => {
    const ordered = calendarDayEvents([WORK_TIMED, FAMILY_TIMED, ALL_DAY]);

    expect(ordered).toHaveLength(3);
    expect(ordered[0]!.id).toBe('family:allday');
    expect(ordered[1]!.id).toBe('work:sponsor');
    expect(ordered[2]!.id).toBe('family:soccer');
    expect(calendarDayEvents([])).toHaveLength(0);

    expect(calendarFeedLabel(CONNECTED_FEEDS, 'work')).toBe('Dad · work');
    expect(calendarFeedLabel(CONNECTED_FEEDS, 'family')).toBe('Family');
    expect(calendarFeedLabel([], 'work')).toBeNull();
  });
});
