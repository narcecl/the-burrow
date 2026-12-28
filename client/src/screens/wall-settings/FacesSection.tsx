/**
 * The parents' wall settings, the faces: each person's photo and the names a title may call them (run ISA wall-kit, ISC-11, ISC-12):
 * lane C's file, one section of /wall-settings (WallSettings.tsx). A parent
 * signed in on a phone sets it here; nothing in it is reachable from the wall.
 *
 * The approved mockup (beats-9-parents.html, screens 7 and 8): the family in a
 * card, each in a gold ring with "Photo" or "Letter" in words and a Choose or
 * Change button; Choose opens the faces the photo library already knows, one
 * tap picks one, and "Use the letter" goes back. One line under each person,
 * added on 2026-11-22, holds the names a title may call them
 * (their first name, which always counts, and nicknames), typed and saved on
 * that line.
 *
 * This is a phone page, outside the wall's files, so it draws the faces
 * themselves, from the family's own signed-in face route.
 */
import { useEffect, useRef, useState } from 'react';
import { ApiError } from '../../api.ts';
import { createAnswerOrder } from '../../answer-order.ts';
import type { WallSettingsSectionProps } from './sections.ts';
import { facesApi, lineFromNames, namesFromLine, type FacesPage } from './faces-api.ts';
import { WSF } from './faces-styles.ts';

export const READY: boolean = true;

type Person = FacesPage['people'][number];

function letterOf(name: string): string {
  return (Array.from(name.trim())[0] ?? '').toLocaleUpperCase('en-US');
}

/** A person in a gold ring: their face, or their letter. */
function Ring({ face, name, big = false }: { face: string | null; name: string; big?: boolean }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => { setBroken(false); }, [face]);
  return (
    <span className={WSF.ring} data-big={big ? 'true' : undefined}>
      {face && !broken ? <img className={WSF.ringImage} src={face} alt="" onError={() => setBroken(true)} /> : <b className={WSF.ringLetter} aria-hidden="true">{letterOf(name)}</b>}
    </span>
  );
}

function BackButton({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <button type="button" className={WSF.back} aria-label={label} onClick={onBack}>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15 5l-7 7 7 7" /></svg>
    </button>
  );
}

function message(error: unknown): string {
  return error instanceof ApiError || error instanceof Error ? error.message : 'No se pudo guardar. Intenta de nuevo.';
}

/** One person's line of names: typed, then saved on its own button. */
export function NamesLine({ person, busy, onSave }: { person: Person; busy: boolean; onSave: (line: string) => Promise<string | null> }) {
  const saved = lineFromNames(person.names);
  const [draft, setDraft] = useState(saved);
  const [problem, setProblem] = useState<string | null>(null);
  const prevSaved = useRef(saved);
  const editedWhileSaving = useRef(false);
  const savingRef = useRef(false);
  useEffect(() => {
    const prev = prevSaved.current;
    prevSaved.current = saved;
    setDraft((current) => {
      if (editedWhileSaving.current) return current;
      const trimmed = current.trim();
      return trimmed !== prev ? current : saved;
    });
  }, [saved]);
  const changed = draft.trim() !== saved;
  const inputId = `wsf-names-${person.id}`;
  return (
    <form
      className={WSF.names}
      onSubmit={(event) => {
        event.preventDefault();
        const line = draft;
        savingRef.current = true;
        editedWhileSaving.current = false;
        void onSave(line).then((refused) => {
          savingRef.current = false;
          setProblem(refused);
        });
      }}
    >
      <label className={WSF.namesLabel} htmlFor={inputId}>Se le dice</label>
      <input
        className={WSF.namesInput}
        id={inputId}
        type="text"
        value={draft}
        autoComplete="off"
        autoCapitalize="words"
        spellCheck={false}
        aria-describedby={`${inputId}-help`}
        onChange={(event) => {
          if (savingRef.current) editedWhileSaving.current = true;
          const value = event.currentTarget.value;
          setDraft(value);
          setProblem(null);
        }}
      />
      <button type="submit" className={WSF.button} disabled={busy || !changed}>Guardar</button>
      <p id={`${inputId}-help`} className={problem ? WSF.namesProblem : WSF.namesHelp} role={problem ? 'alert' : undefined}>
        {problem ?? (person.first_name_only ? 'Su primer nombre. Agrega apodos separados por comas.' : 'Su primer nombre siempre vale. Agrega apodos después, separados por comas.')}
      </p>
    </form>
  );
}

/** Screen 8: the faces the photo library knows, one tap to choose. */
export function Chooser({ person, page, busy, problem, onPick, onBack }: {
  person: Person;
  page: FacesPage;
  busy: boolean;
  problem: string | null;
  onPick: (personId: string | null) => void;
  onBack: () => void;
}) {
  const chosen = page.library.find((face) => face.id === person.photo) ?? null;
  return (
    <section className={WSF.page} aria-label={`Cara de ${person.name}`}>
      <div className={WSF.bar}>
        <BackButton label="Volver a Caras" onBack={onBack} />
        <div className={WSF.title}><h1 className={WSF.h1}>Cara de {person.name}</h1><p className={WSF.subtitle}>de la biblioteca de fotos</p></div>
      </div>
      <div className={WSF.card}>
        <p className={WSF.label}>En la pared</p>
        <div className={WSF.preview}>
          <Ring face={chosen?.face ?? null} name={person.name} big />
          <div><span>así:</span><time>16:30</time><b>Práctica de {person.name}</b></div>
        </div>
      </div>
      <div className={WSF.card}>
        <p className={WSF.label}>Caras que conoce <em>{page.library.length === 1 ? '1 persona' : `${page.library.length} personas`}</em></p>
        {page.library.length === 0 ? (
          <p className={WSF.note}>{page.library_connected ? 'La biblioteca de fotos aún no conoce caras por nombre.' : 'La biblioteca de fotos no está conectada, así que no hay caras para elegir.'}</p>
        ) : (
          <div className={WSF.library}>
            {page.library.map((face) => {
              const on = face.id === person.photo;
              return (
                <button key={face.id} className={WSF.choice} type="button" aria-pressed={on} disabled={busy} data-face-choice={face.id} onClick={() => { if (!on) onPick(face.id); }}>
                  <Ring face={face.face} name={face.name} />
                  <b className={WSF.choiceName}>{face.name}</b>
                  {on ? <span className={WSF.chosen}>elegida</span> : null}
                </button>
              );
            })}
          </div>
        )}
        <button type="button" className={WSF.wide} aria-pressed={person.photo === null} disabled={busy || person.photo === null} onClick={() => onPick(null)}>
          <Ring face={null} name={person.name} />
          {person.photo === null ? 'Mostrando la letra' : 'Usar la letra'}
        </button>
        {problem ? <p className={WSF.problem} role="alert">{problem}</p> : null}
      </div>
      <p className={WSF.foot}>Las caras solo se ven en la pared de casa y para la familia con sesión iniciada.</p>
    </section>
  );
}

export function FacesSection({ go }: WallSettingsSectionProps) {
  const [page, setPage] = useState<FacesPage | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [choosing, setChoosing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pickProblem, setPickProblem] = useState<string | null>(null);
  const order = useRef(createAnswerOrder()).current;
  const mounted = useRef(true);
  useEffect(() => () => { mounted.current = false; }, []);

  /** Every answer, read or write, lands through one order: an older answer never replaces a newer one. */
  const land = async (send: () => Promise<FacesPage>): Promise<string | null> => {
    const asked = order.ask();
    setBusy(true);
    try {
      const answer = await send();
      if (mounted.current && order.show(asked)) { setPage(answer); setFailed(null); }
      return null;
    } catch (error) {
      return message(error);
    } finally {
      if (mounted.current) setBusy(false);
    }
  };

  useEffect(() => {
    void land(() => facesApi.page()).then((problem) => { if (problem && mounted.current) setFailed(problem); });
    // Read once, when the page opens; every change answers with the page itself.
  }, []);

  const person = page && choosing ? page.people.find((entry) => entry.id === choosing) ?? null : null;
  if (page && person) {
    return (
      <Chooser
        person={person}
        page={page}
        busy={busy}
        problem={pickProblem}
        onBack={() => { setChoosing(null); setPickProblem(null); }}
        onPick={(personId) => {
          const userId = person.id;
          setPickProblem(null);
          void land(() => facesApi.choose(userId, personId)).then((problem) => { if (mounted.current) setPickProblem(problem); });
        }}
      />
    );
  }

  return (
    <section className={WSF.page} aria-label="Caras">
      <div className={WSF.bar}>
        <BackButton label="Volver a la pared de la cocina" onBack={() => go('/wall-settings')} />
        <div className={WSF.title}><h1 className={WSF.h1}>Caras</h1><p className={WSF.subtitle}>en cada evento y lista</p></div>
      </div>
      {!page ? (
        <p className={WSF.status} role="status">{failed ?? 'Abriendo las caras…'}</p>
      ) : (
        <div className={WSF.card}>
          {page.people.map((entry) => (
            <div key={entry.id} className={WSF.person} data-face-person={entry.id}>
              <button type="button" className={WSF.row} disabled={busy} onClick={() => { setChoosing(entry.id); setPickProblem(null); }}>
                <Ring face={entry.face} name={entry.name} />
                <span className={WSF.who}><b className={WSF.whoName}>{entry.name}</b><span className={WSF.whoKind}>{entry.photo ? 'Foto' : 'Letra'}</span></span>
                <span className={WSF.button}>{entry.photo ? 'Cambiar' : 'Elegir'}</span>
              </button>
              <NamesLine person={entry} busy={busy} onSave={(line) => land(() => facesApi.names(entry.id, namesFromLine(line)))} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
