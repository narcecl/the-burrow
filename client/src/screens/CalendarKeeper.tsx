import { useEffect, useRef, useState } from 'react';
import {
  api,
  isRefusal,
  type CalendarFeed,
  type CalendarFeedId,
  type CalendarState,
  type Person,
} from '../api.ts';
import { kept } from '../kept.ts';
import { Masthead } from '../ui.tsx';
import { agoLabel, clockLabel } from './Calendar.tsx';

/**
 * THE CALENDAR — the Keeper's desk.
 *
 * Two feeds, their state, and the three things a Keeper can do about it.
 * The page never prints a credential: the only fields it renders are the
 * feed's label, the person it is bound to, the account address, the sync
 * times and the last error the server reported. The credentials themselves
 * live in an env drop-in on the VM and are never sent to the browser.
 */

/** The env drop-in that holds the Google credentials. Named, never read. */
export const CALENDAR_DROP_IN = 'burrow.service.d/calendar.conf';

// The desk sits on the jewel ground (--on-*); each feed is a cream .card (--ink*).
export const KEEPER = {
  page: 'cal-keeper mx-auto my-0 box-border w-full min-w-0 max-w-[780px] pb-12 text-on-bg [&_*]:box-border [&_*::before]:box-border [&_*::after]:box-border [&_.subline]:[text-wrap:balance]!',
  // app.css drops the inline padding of every *-stack below the desk; so does this one.
  stack: 'w-full min-w-0 px-4 py-0 max-[1100px]:px-0',
  note: 'mx-0 mt-0 mb-4 text-[13px] leading-[1.5] text-on-bg-2',
  foot: 'mx-0 mt-6 mb-0 text-[13px] leading-[1.5] text-on-bg-2',
  code: '[font-family:inherit] text-[12px] text-on-bg-2 wrap-anywhere',
  feeds: 'm-0 grid list-none gap-4 p-0',
  feed: 'cal-keeper-feed min-w-0 text-ink wrap-anywhere',
  head: 'flex flex-wrap items-baseline gap-x-3 gap-y-2',
  title: 'm-0 font-display text-[18px] font-semibold',
  titleFeed: { family: 'text-cal-family', work: 'text-cal-work' } as Record<CalendarFeedId, string>,
  state: 'cal-keeper-state text-[12px] tracking-[.06em]',
  facts: 'mx-0 mt-3 mb-0 grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-2',
  term: 'font-display text-[11px] tracking-[.12em] text-ink-2 uppercase',
  value: 'mx-0 mt-0.5 mb-0 text-[14px] text-ink',
  error: 'mx-0 mt-3 mb-0 text-[13px] text-accent-ink',
  actions: 'mt-4 flex flex-wrap gap-2',
  action:
    'cal-keeper-action min-h-11 min-w-11 cursor-pointer touch-manipulation rounded-(--radius-sm) border border-line-soft ' +
    'bg-surface-2 px-4 py-2 font-display text-[13px] text-ink disabled:cursor-default disabled:text-ink-2 ' +
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line',
};

const ROWS: CalendarFeedId[] = ['family', 'work'];

export function canOpenCalendarKeeper(role: Person['role']): boolean {
  return role === 'admin';
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : 'El escritorio del calendario no respondió.';
}

export function feedStateWord(feed: CalendarFeed): string {
  if (feed.state === 'connected') return feed.stale ? 'conectado · puede estar desactualizado' : 'conectado';
  if (feed.state === 'paused') return 'en pausa';
  if (feed.state === 'disconnected') return 'desconectado';
  return 'no conectado';
}

export function lastSyncedWord(feed: CalendarFeed, now: Date, tz?: string | null): string {
  if (!feed.last_synced_at) return 'nunca se ha sincronizado';
  return `${clockLabel(feed.last_synced_at, tz)} · ${agoLabel(feed.last_synced_at, now)}`;
}

export function applyFeed(state: CalendarState, feed: CalendarFeed): CalendarState {
  return {
    ...state,
    feeds: state.feeds.map((row) => (row.id === feed.id ? feed : row)),
  };
}

export function nothingConfigured(state: CalendarState): boolean {
  return state.feeds.every((feed) => feed.state === 'not_connected');
}

export type CalendarFeedAction = 'sync' | 'pause' | 'resume';

export function actionsFor(feed: CalendarFeed): CalendarFeedAction[] {
  if (feed.state === 'not_connected') return [];
  if (feed.state === 'paused') return ['resume'];
  return ['sync', 'pause'];
}

const ACTION_LABEL: Record<CalendarFeedAction, string> = {
  sync: 'Sincronizar ahora',
  pause: 'Pausar',
  resume: 'Reanudar',
};

export function FeedRow({
  id,
  feed,
  now,
  tz,
  pending,
  onAction,
}: {
  id: CalendarFeedId;
  feed: CalendarFeed | null;
  now: Date;
  tz: string | null;
  pending: string | null;
  onAction: (feed: CalendarFeed, action: CalendarFeedAction) => void;
}) {
  const fallback = id === 'family' ? 'Familia' : 'Trabajo';
  return (
    <li className={`card ${KEEPER.feed}`} data-feed={id}>
      <div className={KEEPER.head}>
        <h3 className={`${KEEPER.title} ${KEEPER.titleFeed[id]}`}>{feed?.label ?? fallback}</h3>
        <span className={`${KEEPER.state} ${feed?.state === 'disconnected' ? 'text-accent-ink' : 'text-ink-2'}`} data-state={feed?.state ?? 'not_connected'}>
          {feed ? feedStateWord(feed) : 'no conectado'}
        </span>
      </div>
      <dl className={KEEPER.facts}>
        <div>
          <dt className={KEEPER.term}>Vinculado a</dt>
          <dd className={KEEPER.value}>{feed?.person?.name ?? 'la casa'}</dd>
        </div>
        <div>
          <dt className={KEEPER.term}>Cuenta</dt>
          <dd className={KEEPER.value}>{feed?.account_email ?? 'ninguna registrada'}</dd>
        </div>
        <div>
          <dt className={KEEPER.term}>Última sincronización</dt>
          <dd className={KEEPER.value}>{feed ? lastSyncedWord(feed, now, tz) : 'nunca se ha sincronizado'}</dd>
        </div>
      </dl>
      {feed?.last_error ? (
        <p className={KEEPER.error} role="status">Último error: {feed.last_error}</p>
      ) : null}
      {feed && actionsFor(feed).length > 0 ? (
        <div className={KEEPER.actions}>
          {actionsFor(feed).map((action) => (
            <button
              className={KEEPER.action}
              type="button"
              key={action}
              data-cal-action={`${feed.id}:${action}`}
              disabled={pending !== null}
              onClick={() => onAction(feed, action)}
            >
              {pending === `${feed.id}:${action}` ? 'Trabajando…' : ACTION_LABEL[action]}
            </button>
          ))}
        </div>
      ) : null}
    </li>
  );
}

export function CalendarKeeperView({
  state,
  now,
  pending,
  notice,
  onAction,
}: {
  state: CalendarState;
  now: Date;
  pending: string | null;
  notice: string | null;
  onAction: (feed: CalendarFeed, action: CalendarFeedAction) => void;
}) {
  const empty = nothingConfigured(state);
  return (
    <main className={KEEPER.page}>
      <Masthead title="El Calendario" sub="el escritorio del Guardián — dos fuentes, solo lectura" />
      <div className={KEEPER.stack}>
        {notice ? <p className={KEEPER.note} role="status">{notice}</p> : null}
        {empty ? (
          <p className={KEEPER.note} data-cal-state="unconfigured">
            Ninguna fuente está conectada aún. Las credenciales de Google viven en el
            archivo de entorno <code className={KEEPER.code}>{CALENDAR_DROP_IN}</code> en el equipo de La Madriguera;
            hasta que estén instaladas no hay nada que sincronizar aquí y nada está mal.
          </p>
        ) : null}
        <ul className={KEEPER.feeds}>
          {ROWS.map((id) => (
            <FeedRow
              id={id}
              feed={state.feeds.find((feed) => feed.id === id) ?? null}
              now={now}
              tz={state.tz}
              pending={pending}
              onAction={onAction}
              key={id}
            />
          ))}
        </ul>
        <p className={KEEPER.foot}>
          La Madriguera solo lee estos calendarios. Nada de aquí escribe de vuelta a Google.
        </p>
      </div>
    </main>
  );
}

export function CalendarKeeperUnavailable({
  loaded,
  notice,
  onRetry,
}: {
  loaded: boolean;
  notice: string | null;
  onRetry: () => void;
}) {
  return (
    <main className={KEEPER.page}>
      <Masthead title="El Calendario" sub="el escritorio del Guardián — dos fuentes, solo lectura" />
      <div className={KEEPER.stack}>
        {loaded ? (
          <>
            <p className={KEEPER.note} data-cal-state="unconfigured">
              El Calendario aún no está conectado. Sus credenciales de Google viven en el
              archivo de entorno <code className={KEEPER.code}>{CALENDAR_DROP_IN}</code> en el equipo de La Madriguera;
              hasta que estén instaladas no hay nada que sincronizar aquí.
            </p>
            {notice ? <p className={KEEPER.note} role="status">{notice}</p> : null}
            <button className={KEEPER.action} type="button" onClick={onRetry}>
              Inténtalo de nuevo
            </button>
          </>
        ) : (
          <p className={KEEPER.note} role="status">Abriendo el escritorio del calendario…</p>
        )}
      </div>
    </main>
  );
}

export function CalendarKeeper() {
  const [state, setState] = useState<CalendarState | null>(() => kept(() => api.calendarKeeper()) ?? null);
  const [loaded, setLoaded] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const pendingRef = useRef<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function load(): void {
    api.calendarKeeper()
      .then((next) => {
        setState(next);
        setNotice(null);
      })
      .catch((error: unknown) => {
        // The routes may not exist yet, or the desk may be refusing. Either
        // way the Keeper sees an honest "not connected", never a crash. A desk
        // already showing from an earlier copy stays up on any failure but a
        // refusal (smooth pass ruling iv, ISC-94, ISC-36); with none showing
        // it is null already.
        setState((current) => (isRefusal(error) ? null : current));
        setNotice(message(error));
      })
      .finally(() => setLoaded(true));
  }

  useEffect(load, []);

  function run(feed: CalendarFeed, action: CalendarFeedAction): void {
    const key = `${feed.id}:${action}`;
    if (pendingRef.current !== null) return;
    pendingRef.current = key;
    setPending(key);
    setNotice(null);
    api.calendarFeedAction(feed.id, action)
      .then((updated) => {
        setState((current) => (current ? applyFeed(current, updated) : current));
        setNotice(`${updated.label} está ${feedStateWord(updated)}.`);
      })
      .catch((error: unknown) => setNotice(message(error)))
      .finally(() => {
        pendingRef.current = null;
        setPending(null);
      });
  }

  if (!state) {
    return (
      <CalendarKeeperUnavailable
        loaded={loaded}
        notice={notice}
        onRetry={() => { setLoaded(false); load(); }}
      />
    );
  }

  return (
    <CalendarKeeperView
      state={state}
      now={new Date()}
      pending={pending}
      notice={notice}
      onAction={run}
    />
  );
}
