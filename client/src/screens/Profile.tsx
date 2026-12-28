import { useEffect, useRef, useState } from 'react';
import {
  api,
  type ActivityPerson,
  type FamilyPerson,
  type Letter,
  type OutboxLetter,
  type Owl,
  type Person,
} from '../api.ts';
import { Masthead } from '../ui.tsx';
import { back } from '../navigation.ts';
import { familyLine, formatBirthday } from './Family.tsx';
import { LayeredLetter, letterLayers, positionedTextReadingOrder, postDay, voiceLength } from './Owlery.tsx';

const PAGE = 'mx-auto max-w-[520px]';
const ACTIONS = 'px-4 pb-3 max-[1100px]:px-(--page-gutter)';
const BACK =
  'min-h-11 min-w-11 cursor-pointer border-0 bg-transparent px-0 py-[7px] font-display text-[11px] uppercase tracking-[.14em] text-on-bg-2 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-3 focus-visible:outline-on-accent max-[1100px]:inline-flex max-[1100px]:items-center max-[1100px]:rounded-sm max-[1100px]:border max-[1100px]:border-solid max-[1100px]:border-on-bg-3 max-[1100px]:px-3 max-[1100px]:py-2 max-[1100px]:[font:13px/1.4_var(--display)] max-[1100px]:normal-case max-[1100px]:tracking-normal';
const GROUND_NOTE = 'mx-4 my-2 text-center text-on-bg-2';
const CARD = 'card';
const TITLE = 'mx-0 mt-0 mb-[13px] font-display text-[19px] font-normal tracking-normal text-ink';
const FACT = 'flex justify-between gap-3.5 py-2 [border-bottom:1px_dotted_var(--line-soft)] max-[1100px]:last:border-b-0';
const EMPTY = 'm-0 rounded-sm border border-dashed border-line-soft bg-surface-2 px-3 py-2 text-ink-2';

export type ProfileLetter = {
  direction: 'from' | 'to';
  letter: Letter | OutboxLetter;
};

export function lettersBetween(
  viewerId: string,
  personId: string,
  received: readonly Letter[],
  sent: readonly OutboxLetter[],
): ProfileLetter[] {
  if (viewerId === personId) return [];
  return [
    ...received
      .filter((letter) => letter.sender === personId && letter.audience === viewerId)
      .map((letter) => ({ direction: 'from' as const, letter })),
    ...sent
      .filter((letter) => letter.sender === viewerId && letter.audience === personId)
      .map((letter) => ({ direction: 'to' as const, letter })),
  ].sort(
    (a, b) =>
      new Date(b.letter.sent_at).getTime() - new Date(a.letter.sent_at).getTime(),
  );
}

type ProfileData = {
  person: FamilyPerson;
  people: FamilyPerson[];
  owl: Owl | null;
  letters: ProfileLetter[];
  activity: ActivityPerson | null;
};

export function canSeeProfileActivity(
  viewer: Pick<Person, 'id' | 'role'>,
  personId: string,
): boolean {
  return viewer.id === personId || viewer.role === 'admin';
}

export function Profile({
  me,
  slug,
  go,
}: {
  me: Person;
  slug: string;
  go: (path: string) => void;
}) {
  const [data, setData] = useState<ProfileData | null>(null);
  const [missing, setMissing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let current = true;
    setData(null);
    setMissing(false);
    setNotice(null);

    api.people()
      .then(async (people) => {
        const person = people.find((candidate) => candidate.slug === slug);
        if (!person) {
          if (current) setMissing(true);
          return;
        }
        const activityResult = !canSeeProfileActivity(me, person.id)
          ? Promise.resolve(null)
          : me.role === 'admin'
            ? api.adminActivityOverview().then(
                (overview) =>
                  overview.people.find((row) => row.user_id === person.id) ?? null,
              )
            : api.myActivity();
        const [owlResult, chestResult, outboxResult, activity] =
          await Promise.all([
            api.owls(),
            person.id === me.id ? Promise.resolve({ letters: [] as Letter[] }) : api.chest(person.id),
            person.id === me.id
              ? Promise.resolve({ letters: [] as OutboxLetter[] })
              : api.outbox(person.id),
            activityResult,
          ]);
        if (!current) return;
        setData({
          person,
          people,
          owl: owlResult.owls.find((owl) => owl.user_id === person.id) ?? null,
          letters: lettersBetween(me.id, person.id, chestResult.letters, outboxResult.letters),
          activity,
        });
      })
      .catch((error: unknown) => {
        if (current) {
          setNotice(error instanceof Error ? error.message : 'esa tarjeta de familia no se abrió');
        }
      });

    return () => {
      current = false;
    };
  }, [me.id, me.role, slug]);

  useEffect(() => {
    if (data || missing) headingRef.current?.focus();
  }, [data, missing]);

  if (missing) {
    return (
      <main className={PAGE}>
        <h1 className="pvisually-hidden" ref={headingRef} tabIndex={-1}>Perfil familiar no encontrado</h1>
        <Masthead title="Tarjetas de Familia" />
        <div className={ACTIONS}>
          <button className={BACK} type="button" onClick={() => back('/family', go)}>← volver a la familia</button>
        </div>
        <p className={GROUND_NOTE}>Nadie con ese nombre vive en La Madriguera.</p>
      </main>
    );
  }

  if (!data) {
    return (
      <main className={PAGE}>
        <h1 className="pvisually-hidden" tabIndex={-1}>Abriendo un perfil familiar</h1>
        <Masthead title="Tarjetas de Familia" />
        {notice ? <p className={GROUND_NOTE} aria-live="polite">{notice}</p> : null}
      </main>
    );
  }

  const { person, people, owl, letters, activity } = data;

  return (
    <main className={PAGE} aria-label={`Tarjeta de familia de ${person.name}`}>
      <h1 className="pvisually-hidden" ref={headingRef} tabIndex={-1}>
        Perfil familiar de {person.name}
      </h1>
      <Masthead title={person.name} sub={familyLine(person, people)} />
      <div className={ACTIONS}>
        <button className={BACK} type="button" onClick={() => back('/family', go)}>← volver a la familia</button>
      </div>

      <div className="grid gap-4 px-4 pb-8 max-[1100px]:px-(--page-gutter)">
        <section className={CARD} aria-labelledby="fc-facts">
          <div className="mx-auto mt-0 mb-3.5 grid size-[84px] place-items-center rounded-full border border-line-soft bg-surface-3 text-[42px]" aria-hidden="true">{person.glyph}</div>
          <h2 className={TITLE} id="fc-facts">Sus datos</h2>
          <dl className="m-0">
            <div className={FACT}>
              <dt className="text-ink-2">Cumpleaños</dt>
              <dd className="m-0 text-right text-ink">{formatBirthday(person.birthday)}</dd>
            </div>
            <div className={FACT}>
              <dt className="text-ink-2">Se unió</dt>
              <dd className="m-0 text-right text-ink">{formatJoined(person.created_at)}</dd>
            </div>
          </dl>
          {owl ? <p className="mx-0 mt-3.5 mb-0 font-hand text-[18px] text-ink-2">Su búho es {owl.name}</p> : null}
        </section>

        {activity ? <ProfileActivity activity={activity} /> : null}

        {person.id !== me.id ? (
          <section className={CARD} aria-labelledby="fc-letters">
            <h2 className={TITLE} id="fc-letters">Cartas entre ustedes</h2>
            {letters.length > 0 ? (
              <div className="grid gap-3">
                {letters.map(({ direction, letter }) => (
                  <article className="border-t border-t-line-soft pt-3 first:border-t-0 first:pt-0" key={letter.id}>
                    <div className="mb-[7px] font-display text-[11px] uppercase leading-[1.6] tracking-[.16em] text-ink-2 wrap-anywhere">
                      {direction === 'from' ? `De ${person.name}` : `Para ${person.name}`}
                      {' · '}
                      {postDay(letter.sent_at)}
                    </div>
                    <FamilyLetterPreview
                      letter={letter}
                      from={direction === 'from' ? person.name : me.name}
                    />
                    {letter.voice ? (
                      <audio
                        className="mt-2 block w-full rounded-full border border-line-soft bg-surface-3 p-1 [color-scheme:light] [&::-webkit-media-controls-panel]:bg-surface-3"
                        controls
                        preload="none"
                        aria-label={`${direction === 'from' ? `Voz de ${person.name}` : 'Tu voz'} · ${voiceLength(letter.voice.seconds)}`}
                        src={`/api/media/${letter.voice.media_id}`}
                      />
                    ) : null}
                  </article>
                ))}
              </div>
            ) : (
              <p className={EMPTY}>—</p>
            )}
          </section>
        ) : null}
      </div>
    </main>
  );
}

export function FamilyLetterPreview({ letter, from }: { letter: Letter | OutboxLetter; from: string }) {
  const layers = letterLayers(letter);
  const objects = letter.objects?.objects ?? [];
  const positionedTexts = positionedTextReadingOrder(objects);
  const texts = positionedTexts.length ? positionedTexts.map((object) => object.text)
    : layers.text ? [layers.text] : [];
  const stamps = [...layers.stamps, ...objects.filter((object) => object.type === 'stamp')];
  const hasDrawing = layers.inkLines.length > 0;
  if (!hasDrawing && texts.length === 0 && stamps.length === 0) return null;
  return (
    <div className="grid gap-2 rounded-sm border border-line-soft bg-surface-2 px-3 py-2.5">
      {hasDrawing ? (
        <div className="fc-letter-art">
          <LayeredLetter letter={letter} from={from} className="fc-letter-body" />
        </div>
      ) : null}
      {texts.length > 0 || stamps.length > 0 ? (
        <div className="text-ink-2 [font:18px/28px_var(--hand)] wrap-anywhere">
          {texts.map((text, index) => <p className="m-0 whitespace-pre-wrap [&+p]:mt-2" key={index}>{text}</p>)}
          {stamps.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-2 first:mt-0" aria-hidden="true">
              {stamps.map((stamp, index) => <span className="grid size-[42px] place-items-center rounded-full border-[2.4px] border-gold-ink text-[19px] text-gold-ink" key={index}>{stamp.g}</span>)}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function ProfileActivity({ activity }: { activity: ActivityPerson }) {
  const week = activity.weeks.at(-1);
  const lines = week
      ? [
        week.letters ? `${week.letters} ${week.letters === 1 ? 'carta enviada' : 'cartas enviadas'} esta semana` : null,
        week.other ? `${week.other} ${week.other === 1 ? 'otro cambio en La Madriguera' : 'otros cambios en La Madriguera'} esta semana` : null,
      ].filter((line): line is string => line !== null)
    : [];

  return (
    <section className={CARD} aria-labelledby="fc-activity">
      <h2 className={TITLE} id="fc-activity">En qué he estado</h2>
      {lines.length ? <ul className="m-0 grid gap-2 pl-6 text-ink">{lines.map((line) => <li key={line}>{line}</li>)}</ul> : (
        <p className={EMPTY}>Nada que contar por aquí esta semana.</p>
      )}
    </section>
  );
}

export function formatJoined(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('es', { month: 'long', year: 'numeric' });
}
