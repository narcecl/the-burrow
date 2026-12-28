import { useEffect, useState } from 'react';
import {
  api,
  isRefusal,
  type CalendarDayView,
  type DevotionFace,
  type FamilyPerson,
  type HomeWidgets,
  type PensieveWidget,
  type Person,
} from '../api.ts';
import { Icon, Seal } from '../icons.tsx';
import {
  birthdayLine,
  doneLine,
  greeting,
  homeDateLine,
  isYoungReader,
  planDay,
  type DayPlan,
  type HomeItem,
} from '../home-plan.ts';
import { CalendarDayBody } from './CalendarToday.tsx';
import { HOME_CTA, HOME_HK, HOME_HROW, HOME_HV, HOME_SHEET } from './home-styles.ts';
import { MusicHomeCard, MUSIC_HOME_CARD, MUSIC_HOME_COPY } from './Music.tsx';
import { TasksTodayCard } from './Tasks.tsx';
import { PensieveHomeRow } from './PensieveHome.tsx';
import { ZoneHome } from './ZoneMode.tsx';
import { footprint, kept, keptPage, recordFootprint } from '../kept.ts';

type Props = { me: Person; go: (href: string) => void };

const NONE: ReadonlySet<string> = new Set();
const NOT_SURE = 'No se sabe ahora mismo';

const PAGE =
  'home mx-auto max-w-[560px] px-4 pt-0 pb-8 text-on-bg max-[361px]:px-3 ' +
  'min-[1100px]:max-w-[1000px] min-[1100px]:px-(--page-gutter) min-[1100px]:pt-4';
// En el teléfono solo el nombre de la casa comparte la fila del búho (44 px).
const TOP =
  'home-top touch-only px-0.5 pt-1.5 pb-6 max-[1100px]:-mt-11 max-[1100px]:mb-(--section-gap) max-[1100px]:flex ' +
  'max-[1100px]:min-h-11 max-[1100px]:items-center max-[1100px]:py-0 max-[1100px]:pr-[86px] max-[1100px]:pl-0.5';
const HELLO =
  'm-0 font-display text-[32px] leading-[1.12] font-medium text-on-bg wrap-anywhere max-[361px]:text-[28px] ' +
  'min-[1100px]:text-[42px] [.home-young_&]:text-[36px] max-[361px]:[.home-young_&]:text-[32px] ' +
  'min-[1100px]:[.home-young_&]:text-[46px]';
const COLS =
  'min-[1100px]:mt-10 min-[1100px]:grid min-[1100px]:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] ' +
  'min-[1100px]:[align-items:start] min-[1100px]:gap-12';

const SEC =
  'home-sec mt-8 mb-3 flex items-center gap-3 after:h-px after:flex-1 after:bg-line after:opacity-45 after:content-[\'\'] ' +
  'min-[1100px]:[.home-right>.home-section:first-child_&]:mt-0';

const NEXT =
  `${HOME_SHEET} home-next relative mt-6 min-[1100px]:mt-0 before:pointer-events-none before:absolute before:inset-[5px] ` +
  "before:rounded-(--radius-sm) before:border before:border-line-soft before:content-['']";
const NEXT_PAD = 'p-6 max-[361px]:p-4';
const ALL_DONE = 'home-alldone px-6 py-8 text-center max-[361px]:p-4';
const TITLE = 'm-0 font-display leading-[1.15] font-medium text-ink wrap-anywhere';
const NEXT_TITLE = `${TITLE} text-[28px] [.home-young_&]:text-[32px]`;
const DONE_TITLE = `${TITLE} text-[26px] [.home-young_&]:text-[32px]`;
const NEXT_SUB = 'mx-0 mt-1.5 mb-0 text-[15px] text-ink-2 wrap-anywhere [.home-young_&]:text-[17px]';

const ROWS = `${HOME_SHEET} m-0 list-none p-0 [&>li+li]:[border-top:1px_solid_var(--line-soft)]`;
const ROW =
  'home-row flex w-full touch-manipulation items-center gap-3 px-4 py-2.5 text-left font-body text-[16px] text-ink';
const ROW_BUTTON =
  'cursor-pointer border-0 bg-transparent ' +
  'focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-accent';
const ROW_OPEN = `${ROW} ${ROW_BUTTON} min-h-16 [.home-young_&]:min-h-[76px]`;
const ROW_DONE = `${ROW} min-h-[52px] [.home-young_&]:min-h-[76px]`;
const ICON_DISC =
  'grid size-9 flex-none place-items-center rounded-full [.home-young_&]:size-11 ' +
  '[&_svg.i]:size-5! [.home-young_&_svg.i]:size-6!';
const ICON_PLAIN = `${ICON_DISC} bg-surface-2 text-gold-ink [.home-keepers_&]:bg-surface-3 [.home-keepers_&]:text-ink`;
const ICON_LETTER = `${ICON_DISC} bg-accent text-surface`;
const TXT = 'grid min-w-0 flex-1 gap-0.5';
const T = 'text-[17px] leading-[1.25] wrap-anywhere [.home-young_&]:text-[20px]';
const M = 'text-[14px] leading-[1.3] text-ink-2 wrap-anywhere [.home-young_&]:text-[15px]';
const END = 'flex flex-none items-center gap-1.5';
const VH = 'absolute h-px w-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)]';

export function Home({ me, go }: Props) {
  const [widgets, setWidgets] = useState<HomeWidgets | null>(() => keptPage(() => api.home())?.value.widgets ?? null);
  const [people, setPeople] = useState<FamilyPerson[]>(() => kept(() => api.people()) ?? []);
  const [zoneCountdown, setZoneCountdown] = useState<'morning' | 'evening' | 'anytime' | null>(null);
  const [withheld, setWithheld] = useState<ReadonlySet<string>>(() => keptPage(() => api.home())?.withheld ?? NONE);
  const [homeFailed, setHomeFailed] = useState(false);
  const now = new Date();

  useEffect(() => {
    let current = true;
    const keep = <T,>(set: (value: T) => void) => (value: T) => { if (current) set(value); };
    api.home().then((home) => {
      if (!current) return;
      setWidgets(home.widgets);
      setWithheld(NONE);
      setHomeFailed(false);
    }).catch((error) => {
      if (!current) return;
      if (isRefusal(error)) { setWidgets(null); setWithheld(NONE); } else setHomeFailed(true);
    });
    api.people().then(keep(setPeople)).catch((error) => { if (current && isRefusal(error)) setPeople([]); });
    return () => { current = false; };
  }, [me.id, me.role]);
  const held = { calendar: withheld.has('widgets.calendar'), failed: homeFailed };

  const mine = people.find((person) => person.id === me.id);
  const young = isYoungReader({ role: me.role, birthday: mine?.birthday }, now);
  const birthday = birthdayLine(people, me.id, now);
  const plan = widgets
    ? planDay({ role: me.role, userId: me.id, widgets, bread: null, school: undefined, now })
    : null;

  return (
    <div className={`${PAGE}${young ? ' home-young' : ''}`} data-home-young={young ? 'true' : 'false'}>
      <div className={TOP}>
        <p className="m-0 font-display text-[12px] tracking-[.34em] text-on-bg-2 uppercase">La <b className="font-normal text-on-accent">Madriguera</b></p>
      </div>

      <header className="home-greet">
        <p className="mx-0 mt-0 mb-1.5 text-[11px] tracking-(--track) text-on-bg-3 uppercase">{homeDateLine(now)}</p>
        <h1 className={HELLO}>{greeting(now)}, {me.name}.</h1>
        {birthday ? (
          <p className="mx-0 mt-2.5 mb-0 flex items-center gap-2 text-[16px] text-on-bg-2 italic [&_svg.i]:size-4! [&_svg.i]:text-on-accent!"><Icon name="cake" />{birthday}</p>
        ) : null}
      </header>

      {plan && widgets ? (
        <div className={COLS}>
          <div className="home-left">
            {widgets.tasks ? <ZoneHome key={me.id} me={me} tasks={widgets.tasks} onGirlCountdown={setZoneCountdown} /> : null}
            <HomeUpNext plan={plan} go={go} />
            <HomeYoursToday plan={plan} go={go} />
            <HomeDoneFold plan={plan} go={go} />
            <HomeKeepers items={plan.keepers} go={go} />
          </div>
          <div className="home-right">
            {widgets.tasks ? <TasksTodayCard key={me.id} initial={widgets.tasks} phoneTitle="Tareas" hideZones={zoneCountdown} /> : null}
            {widgets.music ? (
              <MusicHomeCard initial={widgets.music} go={go} measure={(el) => recordFootprint('today.music', el)} />
            ) : withheld.has('widgets.music') ? (
              <section className={MUSIC_HOME_CARD} aria-busy={homeFailed ? undefined : 'true'} style={{ minHeight: footprint('today.music') }}>
                {homeFailed ? <p className={MUSIC_HOME_COPY}>{NOT_SURE}</p> : null}
              </section>
            ) : null}
            <HomeHouse
              calendar={widgets.calendar ?? null}
              pensieve={widgets.pensieve}
              held={held}
              go={go}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SectionHead({ id, title, count }: { id: string; title: string; count?: string }) {
  return (
    <div className={SEC}>
      <h2 id={id} className="m-0 text-[11px] font-normal tracking-(--track) whitespace-nowrap text-on-bg-2 uppercase">{title}</h2>
      {count ? <span className="order-2 text-[12px] whitespace-nowrap text-on-bg-3">{count}</span> : null}
    </div>
  );
}

/** The one card at the top. One thing, one button. */
export function HomeUpNext({ plan, go }: { plan: DayPlan; go: (href: string) => void }) {
  const item = plan.next;
  if (!item) {
    if (plan.done.length > 0) {
      return (
        <section className={`${NEXT} ${ALL_DONE}`} aria-label="Lo siguiente">
          <Seal className="seal home-bigseal" />
          <h2 className={DONE_TITLE}>Todo listo por hoy.</h2>
          <p className={NEXT_SUB}>{doneLine(plan.done)}</p>
        </section>
      );
    }
    return (
      <section className={`${NEXT} ${ALL_DONE}`} aria-label="Lo siguiente">
        <h2 className={DONE_TITLE}>Todo despejado.</h2>
        <p className={NEXT_SUB}>No hay nada esperándote ahora mismo.</p>
      </section>
    );
  }
  return (
    <section className={`${NEXT} ${NEXT_PAD}`} aria-label="Lo siguiente" data-next={item.key}>
      <p className="mx-0 mt-0 mb-2.5 flex items-center gap-2 text-[11px] tracking-(--track) text-accent uppercase [&_svg.i]:size-[18px]!"><Icon name={item.icon} />{item.slot === 'evening' ? 'Esta noche' : 'Lo siguiente'}</p>
      <h2 className={NEXT_TITLE}>{item.title}</h2>
      <p className={NEXT_SUB}>{item.meta}</p>
      {item.note ? <p className="mx-0 mt-4 mb-0 pt-3 text-[14px] text-ink-2 wrap-anywhere [border-top:1px_solid_var(--line-soft)]">{item.note}</p> : null}
      <button className={HOME_CTA} type="button" data-href={item.href} onClick={() => go(item.href)}>
        {item.cta}
        <Icon name="arrow" />
      </button>
    </section>
  );
}

function HomeRow({ item, go, end }: { item: HomeItem; go: (href: string) => void; end: 'ring' | 'chev' }) {
  return (
    <li>
      <button
        className={ROW_OPEN}
        type="button"
        data-href={item.href}
        data-item={item.key}
        onClick={() => go(item.href)}
      >
        <span className={item.letter ? ICON_LETTER : ICON_PLAIN}><Icon name={item.icon} /></span>
        <span className={TXT}>
          <span className={`${T} text-ink${item.letter ? ' italic' : ''}`}>{item.title}</span>
          <span className={M}>{item.meta}</span>
        </span>
        <span className={END}>
          {end === 'ring' ? (
            <>
              <span className="size-6 rounded-full border-[1.5px] border-gold-ink" aria-hidden="true" />
              <span className={VH}>aún no</span>
            </>
          ) : (
            <Icon name="chev" className="i size-[18px]! text-ink-2!" />
          )}
        </span>
      </button>
    </li>
  );
}

/** Everything still to do after Up next, then any open invitations. */
export function HomeYoursToday({ plan, go }: { plan: DayPlan; go: (href: string) => void }) {
  if (plan.today.length === 0 && plan.invitations.length === 0) return null;
  const count = plan.toGo > 0
    ? `${plan.done.length > 0 ? `${plan.done.length} hechas · ` : ''}${plan.toGo} por hacer`
    : undefined;
  return (
    <section className="home-section" aria-labelledby="home-today">
      <SectionHead id="home-today" title="Lo tuyo de hoy" count={count} />
      <ul className={ROWS}>
        {plan.today.map((item) => <HomeRow key={item.key} item={item} go={go} end="ring" />)}
        {plan.invitations.map((item) => <HomeRow key={item.key} item={item} go={go} end="chev" />)}
      </ul>
    </section>
  );
}

function DoneRowContents({ item }: { item: HomeItem }) {
  return (
    <>
      <span className={ICON_PLAIN}><Icon name={item.icon} /></span>
      <span className={TXT}>
        <span className={`${T} text-ink-2`}>{item.title}</span>
        <span className={M}>{item.meta}</span>
      </span>
      <span className={END}>
        <Seal />
        <span className="text-[11px] font-semibold tracking-[.16em] text-gold-ink uppercase">Hecha</span>
      </span>
    </>
  );
}

/** Finished things leave the list and fold away, each with a seal AND the word. */
export function HomeDoneFold({ plan, go }: { plan: DayPlan; go: (href: string) => void }) {
  if (plan.done.length === 0) return null;
  return (
    <details className="group mt-3" open={plan.next === null}>
      <summary className="flex min-h-11 cursor-pointer touch-manipulation items-center gap-2.5 [list-style:none] px-1 py-2.5 text-[14px] text-on-bg-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-accent [&::-webkit-details-marker]:hidden">
        <Icon name="chev" className="i size-4! [transition:transform_var(--motion-fast)_var(--ease-out)] group-open:[transform:rotate(90deg)] motion-reduce:transition-none" />
        Hechas hoy · {plan.done.length}
      </summary>
      <ul className={`${ROWS} mt-2`}>
        {plan.done.map((item) => item.opens ? (
          <li key={item.key} data-item={item.key}>
            <button className={`${ROW_DONE} ${ROW_BUTTON}`} type="button" data-href={item.href} onClick={() => go(item.href)}>
              <DoneRowContents item={item} />
            </button>
          </li>
        ) : (
          <li className={`${ROW_DONE} cursor-default`} key={item.key} data-item={item.key}>
            <DoneRowContents item={item} />
          </li>
        ))}
      </ul>
    </details>
  );
}

/** Only for a Keeper, and only when a parent is actually needed. */
export function HomeKeepers({ items, go }: { items: HomeItem[]; go: (href: string) => void }) {
  if (items.length === 0) return null;
  return (
    <section
      className="home-section home-keepers"
      aria-labelledby="home-keepers"
      ref={(el) => recordFootprint('today.keepers', el)}
    >
      <SectionHead id="home-keepers" title="Para los Guardianes" />
      <ul className={ROWS}>
        {items.map((item) => <HomeRow key={item.key} item={item} go={go} end="chev" />)}
      </ul>
    </section>
  );
}

/**
 * The whole house in one card: today's calendar and the Pensieve memory row.
 */
export function HomeHouse({
  calendar,
  go,
  now = new Date(),
  pensieve,
  held,
}: {
  calendar: CalendarDayView | null;
  telly?: unknown;
  tellyHref?: string;
  videos?: unknown;
  videosSeenAt?: string | null;
  go: (href: string) => void;
  now?: Date;
  pensieve?: PensieveWidget;
  held?: { calendar: boolean; telly?: boolean; failed: boolean };
}) {
  const calendarHeld = !calendar && held?.calendar === true;
  if (!calendar && !pensieve && !calendarHeld) return null;
  return (
    <section className="home-section" aria-labelledby="home-house">
      <SectionHead id="home-house" title="La casa" />
      <div className={`${HOME_SHEET} py-2`}>
        {calendar ? (
          <button className={HOME_HROW} type="button" data-href="/calendar" onClick={() => go('/calendar')}>
            <span className={HOME_HK}>Hoy</span>
            <span className={HOME_HV} ref={(el) => recordFootprint('today.calendar', el)}><CalendarDayBody view={calendar} surface="card" now={now} /></span>
          </button>
        ) : calendarHeld ? (
          <button className={HOME_HROW} type="button" data-href="/calendar" onClick={() => go('/calendar')}>
            <span className={HOME_HK}>Hoy</span>
            <HeldValue id="today.calendar" className={HOME_HV} failed={held?.failed === true} />
          </button>
        ) : null}
        {pensieve ? <PensieveHomeRow widget={pensieve} go={go} now={now} /> : null}
      </div>
    </section>
  );
}

function HeldValue({ id, className, failed }: { id: string; className: string; failed: boolean }) {
  return (
    <span className={className} aria-busy={failed ? undefined : 'true'} style={{ minHeight: footprint(id) }}>
      {failed ? NOT_SURE : null}
    </span>
  );
}

/** A face each; a seal AND the word "read" on whoever has read today. No numbers. */
export function HomeReadTogether({ faces }: { faces: DevotionFace[] | null }) {
  if (!faces || faces.length === 0) return null;
  return (
    <section className="home-section" aria-labelledby="home-read">
      <SectionHead id="home-read" title="Leer juntos hoy" />
      <div className={HOME_SHEET}>
        <ul className="m-0 grid list-none grid-cols-[repeat(3,minmax(0,1fr))] content-start [align-items:start] gap-x-2 gap-y-3 p-4 max-[361px]:p-3">
          {faces.map((face) => (
            <li className="flex min-w-0 flex-col items-center gap-1 text-center" key={face.id}>
              <span className={`home-av relative grid size-11 place-items-center rounded-full bg-surface-2 font-display text-[18px] ${face.read ? 'border-2 border-gold text-ink' : 'border-[1.5px] border-line-soft text-ink-2'}`} aria-hidden="true">
                {face.name.slice(0, 1).toLocaleUpperCase()}
                {face.read ? <Seal /> : null}
              </span>
              <span className="max-w-full text-[13px] text-ink wrap-anywhere">{face.name}</span>
              <span className="min-h-3.5 text-[11px] tracking-[.14em] text-ink-2 uppercase">
                {face.read ? 'leído' : <span className={VH}>aún no</span>}
              </span>
            </li>
          ))}
        </ul>
        <p className="home-faces-cap m-0 flex items-center gap-2 px-4 pt-0 pb-4 text-[13px] text-ink-2"><Seal /> un sello significa que hoy ya leyó la lectura</p>
      </div>
    </section>
  );
}
