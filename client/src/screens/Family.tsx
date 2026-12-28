import { useEffect, useState } from 'react';
import {
  api,
  isRefusal,
  type FamilyPerson,
  type Mailbox,
  type Owl,
  type Person,
  type PrayerWeek,
  type WellnessDay,
} from '../api.ts';
import { kept } from '../kept.ts';
import { Masthead } from '../ui.tsx';
import { owlCornerCopy } from './Owlery.tsx';

const ORDINAL = ['el primero', 'el segundo', 'el tercero', 'el cuarto', 'el quinto', 'el más pequeño'];

/** `fc-card-hit` y `fc-card-link` no llevan estilos propios: son los ganchos del efecto al presionar (app.css). */
const CARD =
  'fc-card-hit relative flex w-full min-w-0 cursor-pointer flex-col overflow-hidden rounded-(--radius) border-[5px] border-double border-gold bg-surface bg-[linear-gradient(168deg,var(--surface-2),var(--surface))] p-(--card-padding) shadow-card';
/** El enlace cubre la tarjeta: lo demás queda debajo y no recibe el toque, salvo el botón. */
const CARD_CONTENT = '[&>:not(a,button)]:pointer-events-none [&>:not(a,button)]:relative [&>:not(a,button)]:z-0 [&>:has(+button)]:mb-[15px]';
const CARD_LINK =
  'fc-card-link absolute inset-0 z-1 rounded-(--radius) focus-visible:outline-3 focus-visible:outline-solid focus-visible:-outline-offset-7 focus-visible:outline-accent';
const ROW = '[border-bottom:1px_dotted_var(--line-soft)] py-[7px]';
const SEND =
  'relative z-2 mt-auto min-h-11 w-full rounded-sm border border-line bg-surface-3 px-3 py-2.5 font-display text-[11px] uppercase tracking-[.12em] text-ink focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent';

export type FamilyMailboxState =
  | { kind: 'loading' }
  | { kind: 'failed' }
  | { kind: 'ready'; mailbox: Mailbox };

export type FamilySendState =
  | { kind: 'none' }
  | { kind: 'send'; label: string }
  | { kind: 'disabled'; label: string };

export function familySendState(
  meId: string,
  personId: string,
  state: FamilyMailboxState,
): FamilySendState {
  if (personId === meId) return { kind: 'none' };
  if (state.kind === 'loading') {
    return { kind: 'disabled', label: 'El Búho está abriendo…' };
  }
  if (state.kind === 'failed') {
    return { kind: 'disabled', label: 'El Búho no pudo abrirse — inténtalo de nuevo pronto' };
  }
  if (state.mailbox.owl && state.mailbox.owl_away) {
    return {
      kind: 'disabled',
      label: `${state.mailbox.owl.name} salió a llevar una carta — vuelve pronto`,
    };
  }
  return { kind: 'send', label: '✉ Enviar una carta' };
}

export function prayerCountWords(count: number): string {
  return `${count} ${count === 1 ? 'oración' : 'oraciones'}`;
}

export function prayersToday(week: PrayerWeek | null, personId: string): number | null {
  if (!week) return null;
  const days = week.people.find((row) => row.person === personId)?.days;
  return days?.find((entry) => entry.day === week.today)?.count ?? null;
}

export function familyLine(person: FamilyPerson, people: readonly FamilyPerson[]): string {
  if (person.role === 'admin') return 'guardián de la madriguera';
  const rank = people.filter((candidate) => candidate.role === 'member').indexOf(person);
  return ORDINAL[rank] ?? 'uno de los niños';
}

export function familyOwlLine(owl: Owl & { care: NonNullable<Owl['care']> }): {
  dt: string;
  dd: string;
} {
  const status = owlCornerCopy(owl.care, owl.name).status;
  return {
    dt: owl.name,
    dd: `${status.slice(owl.name.length + 1)} · ${owl.care.flights} cartas voladas`,
  };
}

export type WellnessBaseline = {
  status: 'learning' | 'usual' | 'harder' | 'better';
  mean: number | null;
  standardDeviation: number | null;
};

export function wellnessBaseline(
  today: number | null | undefined,
  history: readonly (number | null | undefined)[],
  higherMeans: 'harder' | 'better',
): WellnessBaseline {
  const values = history
    .filter((value): value is number => typeof value === 'number' && Number.isFinite(value))
    .slice(0, 14);
  if (typeof today !== 'number' || !Number.isFinite(today) || values.length < 14) {
    return { status: 'learning', mean: null, standardDeviation: null };
  }

  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  const standardDeviation = Math.sqrt(variance);
  let direction: 'higher' | 'lower' | null = null;
  if (today > mean && (standardDeviation === 0 || today >= mean + standardDeviation)) {
    direction = 'higher';
  } else if (today < mean && (standardDeviation === 0 || today <= mean - standardDeviation)) {
    direction = 'lower';
  }

  const status = direction === null
    ? 'usual'
    : direction === 'higher'
      ? higherMeans
      : higherMeans === 'harder' ? 'better' : 'harder';
  return { status, mean, standardDeviation };
}

type WellnessMetric = 'sleep' | 'activity' | 'stress';
type WellnessChip = { metric: WellnessMetric; label: string; value: string; note: string };

function stressValue(stress: string | null): number | null {
  if (stress === 'restored') return -1;
  if (stress === 'normal') return 0;
  if (stress === 'stressful') return 1;
  return null;
}

function stressLabel(stress: string): string {
  if (stress === 'restored') return 'Recuperado';
  if (stress === 'normal') return 'Estable';
  if (stress === 'stressful') return 'Más estrés';
  return stress.replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase());
}

function baselineNote(metric: WellnessMetric, status: WellnessBaseline['status']): string {
  if (status === 'learning') return 'aprendiendo qué es lo normal';
  if (status === 'usual') return 'nada especial';
  if (status === 'harder') return 'un día más difícil de lo normal';
  if (metric === 'sleep') return 'durmiendo mejor de lo normal';
  if (metric === 'activity') return 'moviéndose mejor de lo normal';
  return 'un día más tranquilo de lo normal';
}

export function wellnessChips(days: readonly WellnessDay[]): {
  day: string;
  chips: WellnessChip[];
} | null {
  const ordered = [...days].sort((a, b) => b.day.localeCompare(a.day));
  const current = ordered[0];
  if (!current) return null;
  const history = ordered.slice(1);
  const chips: WellnessChip[] = [];

  if (current.sleep_score !== null) {
    const baseline = wellnessBaseline(
      current.sleep_score,
      history.map((day) => day.sleep_score),
      'better',
    );
    chips.push({
      metric: 'sleep',
      label: 'Sueño',
      value: String(current.sleep_score),
      note: baselineNote('sleep', baseline.status),
    });
  }
  if (current.activity_score !== null) {
    const baseline = wellnessBaseline(
      current.activity_score,
      history.map((day) => day.activity_score),
      'better',
    );
    chips.push({
      metric: 'activity',
      label: 'Actividad',
      value: String(current.activity_score),
      note: baselineNote('activity', baseline.status),
    });
  }
  if (current.stress !== null) {
    const baseline = wellnessBaseline(
      stressValue(current.stress),
      history.map((day) => stressValue(day.stress)),
      'harder',
    );
    chips.push({
      metric: 'stress',
      label: 'Estrés',
      value: stressLabel(current.stress),
      note: baselineNote('stress', baseline.status),
    });
  }

  return chips.length > 0 ? { day: current.day, chips } : null;
}

export function FamilyWellness({ name, days }: { name: string; days: readonly WellnessDay[] }) {
  const snapshot = wellnessChips(days);
  if (!snapshot) return null;
  const day = new Date(`${snapshot.day}T12:00:00`).toLocaleDateString('es', {
    day: 'numeric',
    month: 'long',
  });

  return (
    <section className="mt-4 border-t border-t-line-soft pt-3 text-ink" aria-label={`Bienestar de ${name} del ${day}`}>
      <p className="mx-0 mt-0 mb-2 font-display text-[11px] uppercase tracking-[.16em] text-ink-2">Bienestar · {day}</p>
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {snapshot.chips.map((chip) => (
          <li
            className="grid min-w-0 flex-[1_1_108px] gap-1 rounded-sm border border-line-soft bg-surface-2 p-2 text-ink wrap-anywhere"
            key={chip.metric}
          >
            <span className="font-display text-[11px] uppercase tracking-[.12em] text-ink-2">{chip.label}</span>
            <strong className="font-display text-[16px] font-normal text-ink">{chip.value}</strong>
            <small className="text-[12px] leading-[1.3] text-ink-2">{chip.note}</small>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * One card per person — the most collectible thing in here.
 *
 * A field we do not know is an em dash, never a guess.
 */
export function Family({
  me,
  go,
}: {
  me: Person;
  go: (path: string) => void;
  seenAs?: boolean;
}) {
  const [people, setPeople] = useState<FamilyPerson[]>(() => kept(() => api.people()) ?? []);
  const [owls, setOwls] = useState<Owl[]>([]);
  const [mailboxState, setMailboxState] = useState<FamilyMailboxState>(() => {
    const box = kept(() => api.mailbox());
    return box ? { kind: 'ready', mailbox: box } : { kind: 'loading' };
  });

  useEffect(() => {
    const refused = (clear: () => void) => (error: unknown) => { if (isRefusal(error)) clear(); };
    api.people().then(setPeople).catch(refused(() => setPeople([])));
    api.owls().then(({ owls }) => setOwls(owls)).catch(() => {});
    api.mailbox()
      .then((mailbox) => setMailboxState({ kind: 'ready', mailbox }))
      .catch((error: unknown) => setMailboxState((now) => (now.kind === 'ready' && !isRefusal(error) ? now : { kind: 'failed' })));
  }, []);

  return (
    <div className="mx-auto max-w-[1040px]">
      <Masthead title="Tarjetas de Familia" sub="una para cada uno" />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,290px),1fr))] gap-4 px-(--page-gutter) pb-4">
        {people.map((p) => {
          const profilePath = `/family/${encodeURIComponent(p.slug)}`;
          const sendState = familySendState(me.id, p.id, mailboxState);
          const owl = owls.find((candidate) => candidate.user_id === p.id);
          const owlLine = owl?.care ? familyOwlLine({ ...owl, care: owl.care }) : null;
          return (
            <article className={`${CARD} ${CARD_CONTENT}`} key={p.id}>
              <a
                className={CARD_LINK}
                href={profilePath}
                aria-label={`Abrir la tarjeta de familia de ${p.name}`}
                onClick={(event) => {
                  event.preventDefault();
                  go(profilePath);
                }}
              />
              <div className="relative grid h-[158px] place-items-center overflow-hidden rounded-sm border border-line-soft bg-surface-3">
                <div className="text-[62px]">{p.glyph}</div>
              </div>
              <h3 className="mx-0 mt-4 mb-0.5 text-center font-display text-[23px] font-normal uppercase tracking-[.16em] text-ink">{p.name}</h3>
              <p className="m-0 text-center font-display text-[11px] uppercase tracking-(--track) text-gold-ink">{familyLine(p, people)}</p>
              <dl className="mx-0 mt-4 mb-0 text-[12.5px]">
                <div className={`flex justify-between gap-3 ${ROW}`}>
                  <dt className="text-ink-2">Cumpleaños</dt>
                  <dd className="m-0 text-right text-ink">{formatBirthday(p.birthday)}</dd>
                </div>
                {owlLine ? (
                  <div className={`grid grid-cols-[minmax(0,1fr)] justify-between gap-1 ${ROW}`}>
                    <dt className="min-w-0 wrap-normal text-ink-2">{owlLine.dt.replace(/(\S)\(/g, '$1 (')}</dt>
                    <dd className="m-0 min-w-0 text-left text-ink-2 wrap-anywhere">{owlLine.dd}</dd>
                  </div>
                ) : null}
              </dl>
              <FamilyWellness name={p.name} days={p.wellness ?? []} />
              {sendState.kind === 'disabled' ? (
                  <button className={`${SEND} cursor-default leading-[1.4]`} type="button" disabled>
                    {sendState.label}
                  </button>
              ) : sendState.kind === 'send' ? (
                  <button
                    className={`${SEND} cursor-pointer`}
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      go(`/owlery?to=${encodeURIComponent(p.id)}`);
                    }}
                  >
                    {sendState.label}
                  </button>
              ) : null}
            </article>
          );
        })}
      </div>
    </div>
  );
}

export function formatBirthday(b: string | null | undefined): string {
  if (!b) return '—';
  const d = new Date(`${b}T12:00:00`);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es', { day: 'numeric', month: 'long' });
}
