import {
  type CalendarDayView,
  type CalendarEvent,
  type CalendarFeed,
  type CalendarPill,
} from '../api.ts';

/**
 * TODAY, in three places: the house card on every family login's home page,
 * the pill line inside it, and the same day shaped for the kitchen wall.
 *
 * The Calendar is a read-only mirror. Nothing here writes, and nothing here
 * invents: the pill's sentence and the work feed's label are composed by the
 * server and rendered verbatim, because the house calls Alex "Dad" and that
 * naming is the server's job, not this file's.
 *
 * Ink: the house card paints cream, so everything inside it takes the
 * --ink* scale. The panel section sits directly on the jewel ground, so it
 * takes --on-*. Getting that backwards makes text invisible, not merely dim.
 *
 * The cal-* class names that remain are hooks: app.css and wall-views.css
 * adjust them on the kitchen wall. No colour here is ever transitioned: each
 * one is chosen by an attribute, and a transitioned one pins at its old value.
 */

type Surface = 'card' | 'ground';

const SHRINK = 'min-w-0 wrap-anywhere';
const LINE = `block w-full ${SHRINK}`;

// The pill is read across a room by a six-year-old: the largest type in either
// surface, and still legible on a 320px phone.
export const PILL: Record<Surface, string> = {
  card: `${LINE} m-0 font-display leading-[1.25] text-[22px] max-[431px]:text-[19px]`,
  ground: `${LINE} m-0 font-display leading-[1.25] text-[36px]`,
};
// Busy is the work feed's own contrast-corrected ink, never raw --accent.
export const PILL_INK: Record<Surface, Record<CalendarPill['kind'], string>> = {
  card: { busy: 'text-[var(--cal-work,var(--accent))]', free: 'text-accent-2', unknown: 'text-ink-2' },
  ground: { busy: 'text-[var(--on-cal-work,var(--on-accent))]', free: 'text-on-ok', unknown: 'text-on-bg-3' },
};
export const EVENTS = 'flex w-full min-w-0 flex-col gap-2';
export const EVENT: Record<Surface, string> = {
  card: `flex w-full flex-wrap items-baseline gap-2 ${SHRINK} text-[15px] max-[431px]:text-[14px]`,
  ground: `flex w-full flex-wrap items-baseline gap-2 ${SHRINK} text-[26px]`,
};
const WHEN: Record<Surface, string> = {
  card: `flex-none ${SHRINK} tabular-nums text-ink-2`,
  ground: `flex-none ${SHRINK} tabular-nums text-on-bg-3`,
};
const FEED_INK: Record<Surface, Record<CalendarEvent['feed'], string>> = {
  card: { family: 'text-[var(--cal-family,var(--accent-2))]', work: 'text-[var(--cal-work,var(--accent))]' },
  ground: { family: 'text-[var(--on-cal-family,var(--on-ok))]', work: 'text-[var(--on-cal-work,var(--on-accent))]' },
};
export const QUIET: Record<Surface, string> = {
  card: `${LINE} text-[15px] text-ink-2`,
  ground: `${LINE} text-[26px] text-on-bg-2`,
};
export const SYNC: Record<Surface, string> = {
  card: `${LINE} text-[12px] tracking-[.04em] text-ink-2`,
  ground: `${LINE} text-[17px] tracking-[.04em] text-on-bg-3`,
};
export const WALL_PANEL = 'cal-panel focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

/** A clock the family reads: 9:40 AM, in the browser's own timezone. */
const CLOCK = new Intl.DateTimeFormat('es', {
  hour: 'numeric',
  minute: '2-digit',
});

/**
 * A feed nobody has connected is not an error and never gets an error's tone.
 * Connected, paused and disconnected all mean "someone wired this up", so the
 * surface has something honest to say about the day.
 */
export function calendarIsConnected(feeds: readonly CalendarFeed[]): boolean {
  return feeds.some((feed) => feed.state !== 'not_connected');
}

/**
 * All-day events first, then the timed ones in the order the server sent them.
 * The contract already promises this order; the partition is a stable one, so
 * running it again costs nothing and the claim holds whoever is upstream.
 */
export function calendarDayEvents(
  events: readonly CalendarEvent[],
): CalendarEvent[] {
  return [
    ...events.filter((event) => event.all_day),
    ...events.filter((event) => !event.all_day),
  ];
}

/**
 * What the surface may claim about its own freshness.
 *
 * Stale data never gets a live-looking line. "synced 4 min ago" reads as a
 * promise that the day below it is current; the moment the server says stale,
 * the wording changes to the plain fact of when we last managed to look.
 */
export function calendarSyncLine(
  view: { synced_at: string | null; stale: boolean },
  now: Date = new Date(),
): string {
  if (!view.synced_at) return 'nunca se ha sincronizado';
  const at = new Date(view.synced_at);
  if (Number.isNaN(at.getTime())) return 'nunca se ha sincronizado';
  if (view.stale) return `última revisión ${CLOCK.format(at)}`;
  const minutes = Math.max(
    0,
    Math.floor((now.getTime() - at.getTime()) / 60_000),
  );
  if (minutes < 1) return 'sincronizado ahora mismo';
  return `sincronizado hace ${minutes} min`;
}

/** The work feed's label, verbatim from the server, or nothing at all. */
export function calendarFeedLabel(
  feeds: readonly CalendarFeed[],
  id: CalendarEvent['feed'],
): string | null {
  return feeds.find((feed) => feed.id === id)?.label ?? null;
}

/**
 * "Dad is busy until 3:00 PM" — the one line the house actually walks past and
 * reads. The sentence is the server's; this only decides how loud it is.
 */
export function CalendarPillLine({
  pill,
  surface = 'card',
}: {
  pill: CalendarPill;
  surface?: 'card' | 'ground';
}) {
  return (
    <span
      className={`cal-pill cal-pill-${surface} ${PILL[surface]} ${PILL_INK[surface][pill.kind]}`}
      data-cal-pill={pill.kind}
      data-cal-surface={surface}
    >
      {pill.text}
    </span>
  );
}

function CalendarEventLine({
  event,
  feeds,
  surface,
}: {
  event: CalendarEvent;
  feeds: readonly CalendarFeed[];
  surface: 'card' | 'ground';
}) {
  // A timed event that arrived without a clock label gets no clock: calling it
  // "all day" would be a claim about the day nobody made.
  const when = event.all_day ? 'todo el día' : event.start_label;
  const label = event.feed === 'work' ? calendarFeedLabel(feeds, 'work') : null;
  return (
    <span
      className={`cal-event cal-event-${surface} ${EVENT[surface]}`}
      data-cal-feed={event.feed}
      data-cal-event={event.id}
    >
      {when ? <span className={`cal-when ${WHEN[surface]}`}>{when}</span> : null}
      <span className={`cal-title ${SHRINK} ${FEED_INK[surface][event.feed]}`}>{event.title}</span>
      {label ? <span className={`cal-feed-label ${SHRINK} text-[.82em] tracking-[.06em] ${FEED_INK[surface][event.feed]}`}>{label}</span> : null}
    </span>
  );
}

/**
 * The day itself: the pill, then the events, then how fresh they are. The home
 * page's house card and the kitchen wall both draw exactly this.
 */
export function CalendarDayBody({
  view,
  surface,
  now,
}: {
  view: CalendarDayView;
  surface: 'card' | 'ground';
  now: Date;
}) {
  // Nobody has connected a calendar yet. That is a setup step, not a fault, so
  // it gets one quiet line and none of the day's furniture.
  if (!calendarIsConnected(view.feeds)) {
    return (
      <span className={`cal-quiet cal-quiet-${surface} ${QUIET[surface]}`} data-cal-state="not_connected">
        El Calendario aún no está conectado
      </span>
    );
  }
  const events = calendarDayEvents(view.events);
  return (
    <>
      <CalendarPillLine pill={view.pill} surface={surface} />
      {events.length > 0 ? (
        <span className={`cal-events ${EVENTS}`}>
          {events.map((event) => (
            <CalendarEventLine
              key={event.id}
              event={event}
              feeds={view.feeds}
              surface={surface}
            />
          ))}
        </span>
      ) : (
        <span className={`cal-empty cal-empty-${surface} ${QUIET[surface]}`}>
          No hay nada en el calendario hoy
        </span>
      )}
      <span className={`cal-sync cal-sync-${surface} ${SYNC[surface]}`} data-cal-stale={view.stale ? 'true' : 'false'}>
        {calendarSyncLine(view, now)}
      </span>
    </>
  );
}

/**
 * The same day on the kitchen wall. Display only: this surface has no login,
 * guests read it, and The Calendar is a mirror — so there is nothing here to
 * press even if a hand reaches for it.
 */
export function CalendarPanelSection({
  block,
  now = new Date(),
}: {
  block: CalendarDayView | null;
  now?: Date;
}) {
  if (!block) return null;
  return (
    <section className={WALL_PANEL} aria-label="El Calendario">
      <p className="label">Hoy</p>
      <CalendarDayBody view={block} surface="ground" now={now} />
    </section>
  );
}
