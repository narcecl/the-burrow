import { useEffect, useRef, useState } from 'react';
import { api, type Person, type TaskItem, type TasksToday, type ZoneModeView } from '../api.ts';
import { Icon, Seal } from '../icons.tsx';
import { TASK_PART_LABEL } from '../tasks-client.ts';
import {
  startZonePolling, zoneAsks, zoneCallBanner, zoneCallFlag, zoneCallNext, zoneClockText, zoneConfirm, zoneControls,
  zoneDoneLine, zoneEnding, zoneHomeSlot, zoneHouseParts, zoneMoment, zoneRoom, zoneRowsFor, zoneSecondsLeft,
  zoneSkew, zoneStartedLine, zoneTime, zoneTrack, type ZoneAction, type ZoneLast, type ZonePart, type ZoneSession,
  ZONE_LOCK_LINE, zoneHouseLocked, zoneLockZones, zoneUnlockConfirm, type ZoneLock,
  ZONE_DONE_WORDS, zoneDoneLabel, zoneDoneTargets, zoneGirlDoneLine,
} from '../zone-mode.ts';
import { onTasksTicked, useTasksToday } from './useTasks.ts';
import { TaskPictureMark } from './TaskMarks.tsx';
import { tapPoint, type TapPoint } from '../tick.ts';
import { footprint, recordFootprint, forgetFootprint } from '../kept.ts';
import '../zone.css';
import { HOME_CTA, HOME_SHEET } from './home-styles.ts';
import { ZG, ZM } from './zone-styles.ts';

/**
 * ZONE MODE on the home page (Phase 48, C26 and C28; mockups
 * zone-mode-home.html and zone-mode-girl.html, approved 2026-11-02).
 *
 * A parent sees one card at the top of the left column: Start in one tap;
 * while it runs, the clock, every girl, the house and +5 / Restart / Stop
 * (Stop and Restart ask once). A girl with the Burrow open sees the
 * countdown on the ground and her own zones on a cream card, ticked through
 * the ordinary Tasks mark. Nothing here is carried by colour alone.
 *
 * Ink: `.home-sheet` and `.card` paint cream and take `--ink*`; the girl's
 * banner and the house faces sit on the jewel ground and take `--on-*`.
 */

// ── following the session ────────────────────────────────────────────────────

/** Polls a Zone Mode view (5 s running, 15 s idle, paused while hidden) and hears every tick on this page. */
export function useZoneMode(load: () => Promise<ZoneModeView>, enabled = true) {
  const [state, setState] = useState<{ view: ZoneModeView | null; skew: number }>({ view: null, skew: 0 });
  const poller = useRef<ReturnType<typeof startZonePolling> | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const polling = startZonePolling({
      load,
      now: Date.now,
      visibility: () => document.visibilityState,
      schedule: (run, delay) => window.setTimeout(run, delay),
      cancel: timer => window.clearTimeout(timer),
      subscribe: listener => { document.addEventListener('visibilitychange', listener); return () => document.removeEventListener('visibilitychange', listener); },
      apply: (view, receivedAt) => setState(prev => ({ view, skew: zoneSkew(view, receivedAt, prev.skew) })),
    });
    poller.current = polling;
    const off = onTasksTicked(() => { void polling.refresh(); });
    return () => { polling.stop(); off(); poller.current = null; };
  }, [load, enabled]);
  return {
    view: state.view,
    skew: state.skew,
    refresh: () => { void poller.current?.refresh(); },
    accept: (view: ZoneModeView) => poller.current?.accept(view),
  };
}

/** Re-render twice a second while `on`, so the local countdown stays within half a second of the server's. */
export function useZoneTick(on: boolean): number {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!on) return;
    const timer = window.setInterval(() => setTick(n => n + 1), 500);
    return () => window.clearInterval(timer);
  }, [on]);
  return Date.now();
}

// ── shared pieces ────────────────────────────────────────────────────────────

export function ZoneGlyph({ name }: { name: 'restart' | 'stop' | 'clock' }) {
  return (
    <svg className="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {name === 'restart' ? <><path d="M4 12a8 8 0 1 0 2.4-5.7" /><path d="M4 4v4.5h4.5" /></>
        : name === 'stop' ? <rect x="6" y="6" width="12" height="12" rx="1" />
        : <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2.5" /><path d="M9.5 2.5h5M12 2.5V5" /></>}
    </svg>
  );
}

/** Elapsed is a hatched fill AND the broom riding it; each call is a flag with words. */
export function ZoneTrack({ session, serverNow, variant, wide = false }: { session: ZoneSession; serverNow: number; variant: 'zm' | 'zw' | 'zg'; wide?: boolean }) {
  const track = zoneTrack(session, serverNow);
  const pct = (x: number) => `${(x * 100).toFixed(2)}%`;
  // El riel de la cocina ('zw') se pinta con zone.css; los de Inicio llevan utilidades.
  const look = variant === 'zm' ? ZM : variant === 'zg' ? ZG : null;
  const cls = (part: 'track' | 'rail' | 'fill' | 'flag' | 'marker') => look ? `${variant}-${part} ${look[part]}` : `${variant}-${part}`;
  return (
    <div className={cls('track')} aria-hidden="true">
      <div className={cls('rail')}><div className={cls('fill')} style={{ width: pct(track.elapsed) }} /></div>
      {track.flags.map((flag, index) => (
        <div
          key={flag.call.kind}
          className={`${cls('flag')}${flag.passed ? ' passed' : ''}${index === track.flags.length - 1 && flag.at > 0.9 ? ' end' : ''}`}
          style={{ left: pct(flag.at) }}
        >
          <i /><span className={look && flag.passed ? look.passed : undefined}>{zoneCallFlag(flag.call, wide)}</span>
        </div>
      ))}
      {variant === 'zw' ? <><span className="zw-starts">{zoneTime(session.started_at, false)}</span><span className="zw-ends">{zoneTime(session.ends_at, false)}</span></> : null}
      <div className={cls('marker')} style={{ left: pct(track.elapsed) }}><Icon name="broom" /></div>
    </div>
  );
}

/**
 * A parent's one tap beside a girl (C47): the word AND the tick, never colour
 * alone; its name says whose zones it ticks. No confirm: it acts at once.
 */
/** `wall`: on the kitchen wall, whose typeface has no tick, the tick is drawn (Icon), not a character. */
export function ZoneDoneButton({ name, busy = false, onDone, wall = false }: { name: string; busy?: boolean; onDone: () => void; wall?: boolean }) {
  return (
    <button className="zbtn quiet zone-done" type="button" disabled={busy} aria-label={zoneDoneLabel(name)} onClick={onDone}>
      {ZONE_DONE_WORDS}{wall ? <Icon name="check" /> : <span aria-hidden="true">✓</span>}
    </button>
  );
}

function clockLabel(seconds: number): string {
  const m = Math.floor(seconds / 60), s = seconds % 60;
  return `${m} minuto${m === 1 ? '' : 's'} y ${s} segundo${s === 1 ? '' : 's'} restante${m === 1 && s === 0 ? '' : 's'}`;
}

// ── the home page ────────────────────────────────────────────────────────────

/** The home's Zone Mode slot: a parent's card, a girl's countdown while it runs, otherwise nothing. */
export function ZoneHome({ me, tasks, onGirlCountdown }: { me: Person; tasks: TasksToday; onGirlCountdown?: (part: ZonePart | null) => void }) {
  const zone = useZoneMode(api.zoneMode);
  const view = zone.view;
  const slot = zoneHomeSlot(me.role, view);
  // The part whose zones the girl's countdown lists, or null when it is not on.
  const girlPart = slot === 'girl' && view?.session ? view.session.part : null;
  useEffect(() => { onGirlCountdown?.(girlPart); }, [girlPart, onGirlCountdown]);
  if (!view) {
    // The Zone clock is never kept: until its own read answers, the slot keeps the height it last had on this page
    // and says nothing (smooth pass CONTRACT.md §3.3, §7.6). No kept value reaches the poll or `apply()`.
    // The box takes the class of the slot last drawn, so its margins match too.
    const height = footprint('today.zone');
    return height === undefined ? null : <div className={zoneHeldClass} aria-busy="true" style={{ minHeight: height }} />;
  }
  if (slot === 'card') return <ZoneHomeCard me={me} view={view} skew={zone.skew} onView={zone.accept} measure={measureZoneSheet} />;
  if (slot === 'girl' && view.session) return <ZoneGirl me={me} session={view.session} skew={zone.skew} initial={tasks} measure={measureZoneGirl} />;
  if (slot === 'locked' && view.lock) return <ZoneLockedHome me={me} lock={view.lock} measure={measureZoneSheet} />;
  // The read has answered and the slot draws nothing: the next held visit keeps no box here.
  forgetFootprint('today.zone');
  return null;
}

/** The class of the Zone slot last measured on this page: the cream sheet (a parent's card, the locked line) or the
 *  girl's countdown. Memory only, like the footprint itself; a document belongs to one person. */
let zoneHeldClass = `${HOME_SHEET} ${ZM.card}`;

/** Records the Zone slot's height on Today whenever a slot renders (smooth pass CONTRACT.md §3.3). */
function measureZoneSheet(el: HTMLElement | null): void {
  if (el === null) return;
  zoneHeldClass = `${HOME_SHEET} ${ZM.card}`;
  recordFootprint('today.zone', el);
}
function measureZoneGirl(el: HTMLElement | null): void {
  if (el === null) return;
  zoneHeldClass = ZG.root;
  recordFootprint('today.zone', el);
}

/**
 * The house lock in words (F6, C45): the one sentence, whose zones still keep
 * it locked, and for a parent an Unlock that asks once. It paints cream, so it
 * takes `--ink*`; the lock is said in words and a symbol, never colour alone.
 */
export function ZoneLockBlock({ lock, canUnlock = false, busy = false, asking = false, onUnlock = NO_UNLOCK, wall = false, doneIds = [], onDone }: {
  lock: ZoneLock; canUnlock?: boolean; busy?: boolean; asking?: boolean; onUnlock?: () => void; wall?: boolean;
  /** A parent's Done beside each girl whose zones keep the house locked (C47). */
  doneIds?: string[]; onDone?: (girl: { user_id: string; name: string }) => void;
}) {
  const [ask, setAsk] = useState(asking);
  const confirm = zoneUnlockConfirm();
  return (
    <div className={`${ZM.lock}${wall ? ' zm-lock-wall' : ''}`} data-lock="locked">
      <p className={ZM.lockLine} role="status"><span aria-hidden="true">🔒 </span>{ZONE_LOCK_LINE}</p>
      {lock.open.length ? (
        <ul className={ZM.lockOpen} aria-label="Zonas aún abiertas">
          {lock.open.map(girl => (
            <li key={girl.user_id} className={ZM.lockRow}><span className={ZM.lockGlyph} aria-hidden="true">{girl.glyph}</span><span className={ZM.lockText}><b>{girl.name}</b> aún tiene {zoneLockZones(girl.zones)}</span>
              {onDone && doneIds.includes(girl.user_id) ? <ZoneDoneButton name={girl.name} busy={busy} onDone={() => onDone(girl)} /> : null}</li>
          ))}
        </ul>
      ) : null}
      {!canUnlock ? null : ask ? (
        <div className={ZM.lockConfirm} role="group" aria-label={confirm.question}>
          <p className={ZM.question}>{confirm.question}<small>{confirm.detail}</small></p>
          <div className={ZM.row2}>
            <button className="zbtn danger" type="button" disabled={busy} onClick={() => { setAsk(false); onUnlock(); }}>{confirm.yes}</button>
            <button className="zbtn quiet" type="button" onClick={() => setAsk(false)}>Mantenerlo bloqueado</button>
          </div>
        </div>
      ) : (
        <button className={`zbtn quiet ${ZM.unlock}`} type="button" disabled={busy} onClick={() => setAsk(true)}><span aria-hidden="true">🔓</span>Desbloquear</button>
      )}
    </div>
  );
}
const NO_UNLOCK = () => undefined;

/** A girl's home while the house stays locked: the line, above her ordinary list, where her zones already are. */
export function ZoneLockedHome({ me, lock, measure }: { me: Person; lock: ZoneLock; measure?: (el: HTMLElement | null) => void }) {
  const mine = lock.open.some(g => g.user_id === me.id);
  return (
    <section className={`${HOME_SHEET} ${ZM.card}`} aria-label="La Casa está bloqueada" data-zone="locked" ref={measure}>
      <ZoneLockBlock lock={{ ...lock, open: [] }} />
      <p className={ZM.subAfterLock}>{mine ? 'Termina tus zonas en tu lista de Tareas para desbloquearlas.' : 'Tus zonas están listas. Se desbloquean cuando todas las zonas estén listas.'}</p>
    </section>
  );
}

export function ZoneRollCall({ last }: { last: ZoneLast }) {
  const ending = zoneEnding(last);
  return (
    <div className={ZM.last} aria-label="Antes hoy">
      <div className={ZM.lastHead}>
        <span className={ZM.lastKicker}>Antes hoy · terminó {zoneTime(last.ended_at)}</span>
        <span className={ZM.lastOutcome}>{last.outcome === 'swept' ? '✓ ' : ''}<b>{ending.head}</b> · {ending.more}</span>
      </div>
      <ul className={ZM.roll}>
        {last.girls.map(girl => (
          <li key={girl.name} className={`${girl.finished_at ? 'done' : 'not'} ${ZM.rollRow}`}>
            <span className={ZM.rollGlyph} aria-hidden="true">{girl.glyph}</span>
            <span className={ZM.rollNameTime}><span className={ZM.rollName}>{girl.name}</span><span className={girl.finished_at ? ZM.rollTime : ZM.rollTimeNot}>{girl.finished_at ? `terminó ${zoneTime(girl.finished_at, false)}` : 'no terminó'}</span></span>
            {girl.finished_at ? <Seal /> : <span className={ZM.rollRing} aria-hidden="true" />}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ZoneHomeCard({ me, view, skew, onView, act = api.zoneControl, unlock = api.zoneUnlock, markDone = api.zoneGirlDone, measure }: {
  me: Person; view: ZoneModeView; skew: number; onView: (view: ZoneModeView) => void;
  /** Today records the card's height for its held box (smooth pass CONTRACT.md §3.3). */
  measure?: (el: HTMLElement | null) => void;
  act?: (action: ZoneAction) => ReturnType<typeof api.zoneControl>;
  unlock?: () => ReturnType<typeof api.zoneUnlock>;
  markDone?: (userId: string) => ReturnType<typeof api.zoneGirlDone>;
}) {
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState<'stop' | 'restart' | null>(null);
  const [toast, setToast] = useState('');
  const [problem, setProblem] = useState('');
  const [minutes, setMinutes] = useState<number | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    api.zoneSettings().then(s => { if (mounted.current) setMinutes(s.minutes); }).catch(() => undefined);
    return () => { mounted.current = false; };
  }, []);
  const serverNow = useZoneTick(view.active) + skew;
  const session = view.active ? view.session : null;
  const controls = zoneControls(view, view.can_control);

  const doneIds = zoneDoneTargets(view, view.can_control);
  /** A control, Unlock, or a parent's Done beside one girl (C47), which acts at once. */
  const run = async (action: ZoneAction | 'unlock' | { done: { user_id: string; name: string } }) => {
    if (busy) return;
    setBusy(true); setProblem(''); setToast(''); setAsk(null);
    try {
      const answer = action === 'unlock' ? await unlock() : typeof action === 'object' ? await markDone(action.done.user_id) : await act(action);
      if (!mounted.current) return;
      if (answer.ok) {
        onView(answer.view);
        setToast(action === 'unlock' ? 'Desbloqueado. La tele y las computadoras quedan libres.' : typeof action === 'object' ? zoneGirlDoneLine(action.done.name) : zoneDoneLine(action, answer.view));
      }
      else setProblem(answer.message);
    } catch (error) {
      if (mounted.current) setProblem(error instanceof Error ? error.message : 'El Modo Zona no respondió.');
    } finally {
      if (mounted.current) setBusy(false);
    }
  };
  const press = (action: ZoneAction) => { if (zoneAsks(action)) { setAsk(action as 'stop' | 'restart'); setToast(''); } else void run(action); };
  const messages = (
    <>
      {problem ? <p className={ZM.problem} role="alert">{problem}</p> : null}
      <p className={ZM.toast} role="status">{toast}</p>
    </>
  );

  if (!session) {
    const locked = zoneHouseLocked(view);
    return (
      <section className={`${HOME_SHEET} ${ZM.card}`} aria-labelledby="zm-title" data-zone={locked ? 'locked' : 'idle'} ref={measure}>
        <div className={ZM.head}>
          <span className={ZM.broom} aria-hidden="true"><Icon name="broom" /></span>
          <div>
            <h2 className={ZM.title} id="zm-title">Modo Zona</h2>
            <p className={ZM.sub}>{minutes ?? 30} minutos. Pat lo anuncia en todos los altavoces, las luces se ponen azul zona y todas las pantallas cuentan atrás.</p>
          </div>
        </div>
        {locked ? <ZoneLockBlock lock={locked} canUnlock={view.can_control} busy={busy} onUnlock={() => void run('unlock')}
          doneIds={doneIds} onDone={girl => void run({ done: girl })} /> : null}
        {controls.includes('start') ? (
          <button className={`${HOME_CTA} ${ZM.start}`} type="button" disabled={busy} onClick={() => press('start')}>
            <Icon name="play" />{busy ? 'Iniciando…' : 'Iniciar modo zona'}
          </button>
        ) : null}
        {messages}
        {view.last ? <ZoneRollCall last={view.last} /> : null}
      </section>
    );
  }

  const left = zoneSecondsLeft(session, serverNow);
  const confirm = ask ? zoneConfirm(ask, session.minutes) : null;
  return (
    <section className={`${HOME_SHEET} ${ZM.card} ${ZM.live}`} aria-labelledby="zm-title" data-zone="running" ref={measure}>
      <h2 className={ZM.liveTitle} id="zm-title"><span className={ZM.dot} aria-hidden="true" />Modo Zona activado · {session.part === 'morning' ? 'Mañana' : 'Tarde'}</h2>
      <div className={ZM.clockrow}>
        <p className={ZM.clock} role="timer" aria-label={clockLabel(left)}>{zoneClockText(left)}</p>
        <div className={ZM.clockmeta}>
          <span><b>restante</b> · termina <b>{zoneTime(session.ends_at)}</b></span>
          <span>{capital(zoneStartedLine(session, me.name))}</span>
        </div>
      </div>
      <ZoneTrack session={session} serverNow={serverNow} variant="zm" />
      <ul className={ZM.faces} aria-label="Los niños">
        {session.girls.map(girl => {
          const open = girl.open.length;
          return (
            <li key={girl.user_id} className={`${ZM.face}${girl.finished_at ? ' is-done' : ''}`}>
              <span className={`${ZM.av} ${girl.finished_at ? ZM.avDone : ZM.avOpen}`} aria-hidden="true">{girl.glyph}{girl.finished_at ? <Seal /> : null}</span>
              <span className={ZM.faceName}>{girl.name}</span>
              <span className={girl.finished_at ? ZM.faceStateDone : ZM.faceState}>{girl.finished_at ? '✓ listo' : `${open} restantes`}</span>
              {doneIds.includes(girl.user_id) ? <ZoneDoneButton name={girl.name} busy={busy} onDone={() => void run({ done: girl })} /> : null}
            </li>
          );
        })}
      </ul>
      <ZoneHouseChips house={session.house} className={ZM.house} />
      {confirm ? (
        <div className={ZM.confirm} role="group" aria-label={confirm.question}>
          <p className={ZM.question}>{confirm.question}<small>{confirm.detail}</small></p>
          <div className={ZM.row2}>
            <button className="zbtn danger" type="button" disabled={busy} onClick={() => void run(ask!)}>{confirm.yes}</button>
            <button className="zbtn quiet" type="button" onClick={() => setAsk(null)}>Seguir</button>
          </div>
        </div>
      ) : (
        <div className={ZM.controls}>
          <button className="zbtn" type="button" disabled={busy} onClick={() => press('extend')}><b>+5</b>&nbsp;min</button>
          <button className="zbtn quiet" type="button" disabled={busy} onClick={() => press('restart')}><ZoneGlyph name="restart" />Reiniciar</button>
          <button className="zbtn danger" type="button" disabled={busy} onClick={() => press('stop')}><ZoneGlyph name="stop" />Detener</button>
        </div>
      )}
      {messages}
    </section>
  );
}

function capital(text: string) { return text.charAt(0).toUpperCase() + text.slice(1); }

export function ZoneHouseChips({ house, className }: { house: ZoneSession['house']; className: string }) {
  return (
    <ul className={className} aria-label="La Casa">
      {zoneHouseParts(house).map(part => (
        <li key={part.key} className={part.state === 'ok' ? 'ok' : part.state}>
          <span aria-hidden="true">{part.symbol}</span><b>{part.word}</b> {part.rest}
        </li>
      ))}
    </ul>
  );
}

// ── a girl's open Burrow ─────────────────────────────────────────────────────

function ZoneRow({ item, saving, onMark }: { item: TaskItem; saving: boolean; onMark: (item: TaskItem, at?: TapPoint) => void }) {
  const room = zoneRoom(item.name);
  return (
    <div className={`tasks-entry${item.done ? ' is-done' : ''}`}>
      <div className="tasks-row">
        <button className="btn btn-quiet tasks-check" type="button" aria-pressed={item.done} aria-label={`${item.done ? 'Desmarcar' : 'Marcar'} ${room}`} data-saving={saving ? '' : undefined} onClick={event => onMark(item, tapPoint(event))}>
          <span className="tasks-box" aria-hidden="true">{item.done ? '✓' : ''}</span>
        </button>
        <span className="tasks-picture" aria-hidden="true"><TaskPictureMark picture={item.picture} name={item.name} size={60} fill /></span>
        <div className="tasks-text">
          <span className="tasks-name">{room}</span>
          <span className="tasks-meta">{item.done ? `Listo · ${TASK_PART_LABEL[item.part]}` : `${TASK_PART_LABEL[item.part]} · por hacer`}</span>
        </div>
      </div>
      {item.state === 'sent_back' ? <p className="tasks-note">Devuelta: míralo otra vez{item.note ? `. ${item.note}` : '.'}</p> : null}
    </div>
  );
}

export function ZoneGirl({ me, session, skew, initial, measure }: { me: Person; session: ZoneSession; skew: number; initial?: TasksToday; measure?: (el: HTMLElement | null) => void }) {
  const { today, problem, saving, mark } = useTasksToday(initial);
  const [toast, setToast] = useState('');
  const serverNow = useZoneTick(true) + skew;
  return <ZoneGirlView me={me} session={session} serverNow={serverNow} today={today} problem={problem} saving={saving} toast={toast} measure={measure}
    onMark={async (item, at) => {
      const next = await mark(item, undefined, at);
      if (!next) return;
      const rows = zoneRowsFor(next.items, session.part), room = zoneRoom(item.name);
      setToast(rows.length && rows.every(r => r.done) ? 'Todas tus zonas están listas. Pat le avisa a la casa.' : !item.done ? `✓ ${room} marcado.` : `${room} desmarcado.`);
    }} />;
}

const NOT_SAVING = (): boolean => false;

/** The girl's screen, from data alone (rendered directly in tests). */
export function ZoneGirlView({ me, session, serverNow, today, problem = '', saving = NOT_SAVING, toast = '', onMark, measure }: {
  me: Person; session: ZoneSession; serverNow: number; today: TasksToday | null; problem?: string; toast?: string; onMark: (item: TaskItem, at?: TapPoint) => void;
  /** Whether that one zone's tick is saving: only its box carries the in-flight cue (ISC-59). */
  saving?: (item: TaskItem) => boolean;
  /** Today records the countdown's height for its held box (smooth pass CONTRACT.md §3.3). */
  measure?: (el: HTMLElement | null) => void;
}) {
  const left = zoneSecondsLeft(session, serverNow);
  const moment = zoneMoment(session, serverNow);
  const mine = session.girls.find(g => g.user_id === me.id);
  const rows = today ? zoneRowsFor(today.items, session.part) : [];
  const open = rows.filter(r => !r.done);
  const finished = rows.length > 0 && open.length === 0;
  const doneCount = session.girls.filter(g => g.user_id === me.id ? finished || !!g.finished_at : !!g.finished_at).length;
  return (
    <div className={ZG.root} data-zone="girl" data-no-page-motion="" ref={measure}>
      <section className={`${ZG.banner}${moment.lastCall ? ' is-lastcall' : ''}`} aria-label="Modo Zona">
        <p className={ZG.live}><Icon name="broom" />Modo Zona<Icon name="broom" className="i flip" /></p>
        <p className={moment.lastCall ? `${ZG.clock} ${ZG.clockLast}` : ZG.clock} role="timer" aria-label={clockLabel(left)}>{zoneClockText(left)}</p>
        <p className={ZG.clockLabel}><b>{moment.lastCall ? 'Último aviso' : 'minutos restantes'}</b> · termina <b>{zoneTime(session.ends_at, false)}</b></p>
        <ZoneTrack session={session} serverNow={serverNow} variant="zg" />
        {moment.banner ? <p className={ZG.called}><b>★ {zoneCallBanner(moment.banner)} ★</b></p>
          : moment.next ? <p className={ZG.next}>Próximo aviso: <b>{zoneCallNext(moment.next)}</b></p> : null}
      </section>

      {problem ? <p className={ZG.toast} role="alert">{problem}</p> : null}
      {!mine && rows.length === 0 ? (
        <section className={ZG.card} aria-label="Tus zonas"><p className={ZG.tip}>No tienes zonas esta vez. Anima a todos.</p></section>
      ) : !today ? (
        <section className={ZG.card} aria-label="Tus zonas"><p className={ZG.tip} role="status">Abriendo tus zonas…</p></section>
      ) : finished ? (
        <section className={`${ZG.card} ${ZG.win}`} aria-label="Tus zonas">
          <div className={ZG.sparks} aria-hidden="true">{SPARKS.map(([x, y], i) => <span key={i} className="spark bg-gold" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(i * 0.2).toFixed(1)}s` }} />)}</div>
          <Seal />
          <p className={ZG.winKicker}>Todas las zonas listas</p>
          <h2 className={ZG.winTitle}>¡Terminaste tus zonas!</h2>
          <p className={ZG.winText}>{mine?.finished_at ? `${zoneTime(mine.finished_at)} · ` : ''}{session.house.voice === 'ok' ? 'Pat avisó a la casa.' : 'Bien hecho.'}</p>
          <details className={ZG.mine}><summary className={ZG.summary}>Tus {rows.length} zona{rows.length === 1 ? '' : 's'} ✓</summary>
            {rows.map(item => <ZoneRow key={`${item.id}:${item.part}`} item={item} saving={saving(item)} onMark={onMark} />)}
          </details>
        </section>
      ) : (
        <section className={ZG.card} aria-labelledby="zg-mine-h">
          <div className={ZG.head}><h2 id="zg-mine-h" className={ZG.title}>Tus zonas</h2><span className={ZG.count}><b>{open.length} restantes</b> de {rows.length}</span></div>
          <div className={ZG.boxes} aria-hidden="true">{[...rows].sort((a, b) => Number(b.done) - Number(a.done)).map(r => <i key={`${r.id}:${r.part}`} className={`${ZG.box} ${r.done ? ZG.boxDone : ZG.boxOpen}`}>{r.done ? '✓' : ''}</i>)}</div>
          {rows.map(item => <ZoneRow key={`${item.id}:${item.part}`} item={item} saving={saving(item)} onMark={onMark} />)}
          <p className={ZG.tip}>Marca un recuadro cuando el cuarto esté listo. Un progenitor puede devolverlo.</p>
        </section>
      )}
      <p className={ZG.toast} role="status">{toast}</p>

      <section aria-labelledby="zg-house-h">
        <div className={ZG.section}><h2 id="zg-house-h" className={ZG.sectionTitle}>La Casa</h2><span className={ZG.sectionCount}>{doneCount} de {session.girls.length} listos</span></div>
        <ul className={ZG.faces}>
          {session.girls.map(girl => {
            const me_ = girl.user_id === me.id;
            const done = me_ ? finished || !!girl.finished_at : !!girl.finished_at;
            const leftCount = me_ && today ? open.length : girl.open.length;
            return (
              <li key={girl.user_id} className={`${ZG.face}${done ? ' done' : ''}${me_ ? ' me' : ''}`}>
                <span className={`${ZG.av} ${done ? ZG.avDone : ZG.avOpen}${me_ ? ` ${ZG.avMe}` : ''}`} aria-hidden="true">{girl.glyph}{done ? <Seal /> : null}</span>
                <span className={ZG.faceName}>{me_ ? 'Tú' : girl.name}</span>
                <span className={done ? ZG.faceStateDone : ZG.faceState}>{done ? '✓ listo' : `${leftCount} restantes`}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

const SPARKS: [number, number][] = [[8, 8], [18, 26], [10, 44], [24, 6], [76, 6], [90, 24], [82, 42], [70, 26], [30, 30], [64, 10]];

