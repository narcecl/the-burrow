/**
 * The parents' wall settings, the countdowns a parent adds, removes or hides
 * (run ISA wall-kit F4, ISC-35): lane D4's file, one section
 * of /wall-settings (WallSettings.tsx). A parent signed in on a phone sets it
 * here; nothing in it is reachable from the wall.
 *
 * The approved mockup (beats-9-parents.html, screens 9 and 10): every
 * countdown coming, nearest first, each with its date tile, its name, the time
 * left and where it came from in words, and Remove for one a parent or Pat
 * added or Hide for one that came by itself (Show brings a hidden one back).
 * "Add a countdown" opens the second screen: tap something already on the
 * calendar, or type a name and pick a day.
 */
import { useEffect, useRef, useState } from 'react';
import { ApiError } from '../../api.ts';
import { createAnswerOrder } from '../../answer-order.ts';
import { houseDay } from '../../wall/home/header.ts';
import type { WallSettingsSectionProps } from './sections.ts';
import { countdownsApi, dayTile, dayWords, fromWords, lastDay, type CountdownsPage } from './countdowns-api.ts';
import { WSC } from './countdowns-styles.ts';

export const READY: boolean = true;

type Row = CountdownsPage['countdowns'][number];

function message(error: unknown): string {
  return error instanceof ApiError || error instanceof Error ? error.message : 'No se pudo guardar. Intenta de nuevo.';
}

function BackButton({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <button type="button" className={WSC.back} aria-label={label} onClick={onBack}>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15 5l-7 7 7 7" /></svg>
    </button>
  );
}

/** One countdown: its day, its name, the time left, where it came from, and what a parent may do with it. */
export function CountdownRow({ row, busy, onRemove, onHide, onShow }: {
  row: Row;
  busy: boolean;
  onRemove: (id: string) => void;
  onHide: (id: string) => void;
  onShow: (id: string) => void;
}) {
  const tile = dayTile(row.date);
  const action = !row.auto ? 'Quitar' : row.hidden ? 'Mostrar' : 'Ocultar';
  return (
    <div className={WSC.row} data-countdown-row={row.id} data-hidden={row.hidden ? 'true' : undefined}>
      <span className={WSC.tile} aria-hidden="true"><i className={WSC.month}>{tile.month}</i><b className={WSC.day}>{tile.day}</b></span>
      <span className={WSC.text}>
        <b className={row.hidden ? `${WSC.name} line-through` : WSC.name}>{row.label}</b>
        <span className={WSC.left}>{row.words}</span>
        <span className={WSC.meta}>{fromWords(row)}</span>
      </span>
      <button
        type="button"
        className={WSC.act}
        disabled={busy}
        aria-label={`${action} ${row.label}`}
        onClick={() => (action === 'Quitar' ? onRemove(row.id) : action === 'Ocultar' ? onHide(row.id) : onShow(row.id))}
      >
        {action}
      </button>
    </div>
  );
}

/** Screen 10: something on the calendar, or a name and a day. */
export function AddCountdown({ page, busy, problem, onAddEvent, onAddDate, onBack }: {
  page: CountdownsPage;
  busy: boolean;
  problem: string | null;
  onAddEvent: (id: string) => void;
  onAddDate: (name: string, day: string) => void;
  onBack: () => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [day, setDay] = useState('');
  const typed = name.trim() !== '' && day !== '';
  const ready = picked !== null || typed;
  return (
    <section className={WSC.page} aria-label="Agregar una cuenta regresiva">
      <div className={WSC.bar}>
        <BackButton label="Volver a Cuentas regresivas" onBack={onBack} />
        <div className={WSC.title}><h1 className={WSC.h1}>Agregar una cuenta regresiva</h1><p className={WSC.subtitle}>a algo que se acerca</p></div>
      </div>
      <div className={WSC.card}>
        <p className={WSC.label}>En el calendario</p>
        {page.events.length === 0 ? (
          <p className={WSC.note}>Nada en el calendario en los próximos 60 días que no sea ya una cuenta regresiva.</p>
        ) : page.events.map((event) => (
          <button
            key={event.id}
            type="button"
            className={WSC.pick}
            aria-pressed={picked === event.id}
            disabled={busy}
            data-countdown-event={event.id}
            onClick={() => { setPicked(picked === event.id ? null : event.id); setName(''); setDay(''); }}
          >
            <span className={WSC.radio} aria-hidden="true" />
            <span className={WSC.text}><b className={WSC.name}>{event.title}</b><span className={WSC.meta}>{dayWords(event.date)}{picked === event.id ? ' · elegido' : ''}</span></span>
          </button>
        ))}
      </div>
      <p className={WSC.or}>o</p>
      <div className={WSC.card}>
        <label className={WSC.fieldLabel} htmlFor="wsc-name">Nombre</label>
        <input
          id="wsc-name" className={WSC.field} type="text" value={name} maxLength={40} autoComplete="off" autoCapitalize="sentences"
          disabled={busy} placeholder="Viaje al lago" onChange={(event) => { const value = event.currentTarget.value; setName(value); setPicked(null); }}
        />
        <label className={WSC.fieldLabel} htmlFor="wsc-day">Día</label>
        <input
          id="wsc-day" className={WSC.field} type="date" value={day} min={page.today} max={lastDay(page.today)}
          disabled={busy} onChange={(event) => { const value = event.currentTarget.value; setDay(value); setPicked(null); }}
        />
      </div>
      <button
        type="button"
        className={WSC.go}
        disabled={busy || !ready}
        onClick={() => { if (picked !== null) onAddEvent(picked); else if (typed) onAddDate(name, day); }}
      >
        Agregar esta cuenta regresiva
      </button>
      {problem ? <p className={WSC.problem} role="alert">{problem}</p> : null}
      <p className={WSC.said}>O di "Oye Pat, cuenta regresiva para" y su nombre.</p>
    </section>
  );
}

export function CountdownsSection({ go }: WallSettingsSectionProps) {
  const [page, setPage] = useState<CountdownsPage | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const order = useRef(createAnswerOrder()).current;
  const mounted = useRef(true);
  const fetchedDay = useRef<string | null>(null);
  const busyRef = useRef(false);
  busyRef.current = busy;

  /** Every answer, read or write, lands through one order: an older answer never replaces a newer one. */
  const land = async (send: () => Promise<CountdownsPage>): Promise<string | null> => {
    const asked = order.ask();
    const requestDay = houseDay(new Date());
    setBusy(true);
    try {
      const answer = await send();
      if (mounted.current && order.show(asked)) {
        fetchedDay.current = requestDay;
        setPage(answer);
        setFailed(null);
      }
      return null;
    } catch (error) {
      return message(error);
    } finally {
      if (mounted.current) setBusy(false);
    }
  };

  /** Re-read once the house crosses midnight while the page stayed open. */
  const refreshIfNewDay = () => {
    const today = houseDay(new Date());
    if (fetchedDay.current === null || today === fetchedDay.current || busyRef.current) return;
    void land(() => countdownsApi.page()).then((refused) => {
      if (refused && mounted.current) setProblem(refused);
    });
  };

  const change = (send: () => Promise<CountdownsPage>, after?: () => void) => {
    setProblem(null);
    void land(send).then((refused) => {
      if (!mounted.current) return;
      setProblem(refused);
      if (!refused) after?.();
    });
  };

  useEffect(() => {
    mounted.current = true;
    void land(() => countdownsApi.page()).then((refused) => { if (refused && mounted.current) setFailed(refused); });
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return () => { mounted.current = false; };
    }
    const onFocus = () => refreshIfNewDay();
    const onVisible = () => { if (document.visibilityState === 'visible') refreshIfNewDay(); };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      mounted.current = false;
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  if (page && adding) {
    return (
      <AddCountdown
        page={page}
        busy={busy}
        problem={problem}
        onBack={() => { refreshIfNewDay(); setAdding(false); setProblem(null); }}
        onAddEvent={(id) => change(() => countdownsApi.addEvent(id), () => setAdding(false))}
        onAddDate={(name, day) => change(() => countdownsApi.addDate(name, day), () => setAdding(false))}
      />
    );
  }

  return (
    <section className={WSC.page} aria-label="Cuentas regresivas">
      <div className={WSC.bar}>
        <BackButton label="Volver a la pared de la cocina" onBack={() => go('/wall-settings')} />
        <div className={WSC.title}><h1 className={WSC.h1}>Cuentas regresivas</h1><p className={WSC.subtitle}>la más próxima se muestra en la pared</p></div>
      </div>
      {!page ? (
        <p className={WSC.status} role="status">{failed ?? 'Abriendo las cuentas regresivas…'}</p>
      ) : (
        <>
          <button type="button" className={WSC.go} disabled={busy} onClick={() => { refreshIfNewDay(); setAdding(true); setProblem(null); }}>Agregar una cuenta regresiva</button>
          <div className={WSC.card}>
            {page.countdowns.length === 0 ? <p className={WSC.note}>Todavía no hay cuentas regresivas.</p> : page.countdowns.map((row) => (
              <CountdownRow
                key={row.id}
                row={row}
                busy={busy}
                onRemove={(id) => change(() => countdownsApi.remove(id))}
                onHide={(id) => change(() => countdownsApi.hide(id))}
                onShow={(id) => change(() => countdownsApi.show(id))}
              />
            ))}
          </div>
          {problem ? <p className={WSC.problem} role="alert">{problem}</p> : null}
          <p className={WSC.foot}>Una cuenta regresiva desaparece al día siguiente de su fecha. Los cumpleaños muestran los días que faltan, nunca la edad.</p>
        </>
      )}
    </section>
  );
}
