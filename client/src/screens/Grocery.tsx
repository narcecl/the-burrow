import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import {
  api,
  isRefusal,
  type GroceryItem,
  type GroceryState,
  type Person,
} from '../api.ts';
import { readSince, saveLanded } from '../draft.ts';
import { kept } from '../kept.ts';
import { TickGuard, tapPoint, type TapPoint } from '../tick.ts';
import { placeNotice } from '../notice.ts';
import { Masthead } from '../ui.tsx';

type MaybeResult = boolean | void | Promise<boolean | void>;
/** A read of the list: its place in the screen's order (`n`) and the save count when it was sent (`at`). */
type ListRead = { readonly n: number; readonly at: number };

type GroceryViewProps = {
  state: GroceryState;
  pending: string | null;
  notice: string | null;
  onAddItem: (name: string, qtyNote?: string) => MaybeResult;
  onDoneItem: (id: string, at?: TapPoint) => MaybeResult;
  /** Items shown checked before the server has answered: the one tick that runs ahead (ISC-61, ISA Decisions 2026-11-13 07:50). */
  ticked?: ReadonlySet<string>;
  /** True while that item's check-off is saving: its box alone wears the in-flight cue (ISC-59). */
  saving?: (id: string) => boolean;
};
const NONE: ReadonlySet<string> = new Set();
const NOT_SAVING = () => false;

const PAGE = 'mx-auto w-full min-w-0 max-w-[980px] pb-12 text-on-bg';
const STACK = 'w-full min-w-0 px-4 pt-2 max-[1100px]:px-0';
/** `card` sigue siendo la clase compartida: pinta fondo, borde y color de tinta. */
const CARD = 'card min-w-0 wrap-anywhere';
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent';
const FIELD = 'grid min-w-0 gap-1 text-[12px] tracking-[.08em] text-ink-2';
const INPUT = `min-h-11 w-full min-w-0 rounded-sm border border-line-soft bg-surface-2 px-3 py-2 font-body text-[16px] text-ink disabled:cursor-default disabled:opacity-55 ${FOCUS}`;
const ACTION = `min-h-11 cursor-pointer touch-manipulation rounded-sm border-0 bg-accent px-4 py-3 text-center font-display text-[13px] uppercase tracking-[.12em] text-surface disabled:cursor-default disabled:border disabled:border-dashed disabled:border-disabled-line disabled:bg-disabled-bg disabled:font-normal disabled:text-disabled-ink ${FOCUS}`;
const CHECKBOX = `m-0 size-11 min-w-11 cursor-pointer accent-accent disabled:cursor-default disabled:opacity-55 ${FOCUS}`;
/** Bajo el ancho de escritorio, la casilla es la de la app: 30 px crema con borde dorado y ✓, en un blanco táctil de 44 px. */
const CHECKBOX_PHONE =
  "max-[1100px]:inline-grid max-[1100px]:appearance-none max-[1100px]:place-items-center max-[1100px]:rounded-[calc(var(--radius-sm)+7px)] max-[1100px]:border-[7px] max-[1100px]:border-solid max-[1100px]:border-transparent max-[1100px]:bg-surface max-[1100px]:bg-clip-padding max-[1100px]:[box-shadow:inset_0_0_0_var(--border)_var(--gold-ink)] max-[1100px]:[font:22px/1_var(--body)] max-[1100px]:text-surface max-[1100px]:checked:bg-accent max-[1100px]:checked:[box-shadow:inset_0_0_0_var(--border)_var(--accent)] max-[1100px]:checked:before:box-border max-[1100px]:checked:before:content-['✓']";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'La lista de compras no respondió.';
}

function requesterLine(item: GroceryItem): string {
  return [...new Set([item.added_by_name, ...item.requesters])].join(' + ');
}

function ItemAddForm({
  historyNames,
  busy,
  onAdd,
}: {
  historyNames: string[];
  busy: boolean;
  onAdd: (name: string, qtyNote?: string) => MaybeResult;
}) {
  const [name, setName] = useState('');
  const [qtyNote, setQtyNote] = useState('');
  const nameRef = useRef<HTMLInputElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const itemName = name.trim();
    const note = qtyNote.trim();
    if (!itemName || busy) return;
    const accepted = await onAdd(itemName, note || undefined);
    if (accepted === false) return;
    setName('');
    setQtyNote('');
    nameRef.current?.focus();
  }

  return (
    <form className={`${CARD} grid grid-cols-[minmax(0,1fr)_minmax(140px,.6fr)_auto] [align-items:end] gap-3 max-[601px]:grid-cols-[minmax(0,1fr)]`} onSubmit={(event) => void submit(event)}>
      <label className={FIELD}>
        <span>¿Qué necesitamos?</span>
        <input
          ref={nameRef}
          className={INPUT}
          type="text"
          value={name}
          list="grocery-history"
          autoComplete="off"
          enterKeyHint="done"
          required
          disabled={busy}
          onChange={(event) => setName(event.currentTarget.value)}
        />
      </label>
      <label className={FIELD}>
        <span>Cant. / nota <small className="ml-2 text-[12px] tracking-normal text-ink-2">opcional</small></span>
        <input
          className={INPUT}
          type="text"
          value={qtyNote}
          enterKeyHint="done"
          disabled={busy}
          onChange={(event) => setQtyNote(event.currentTarget.value)}
        />
      </label>
      <button className={`${ACTION} w-auto min-w-[154px] max-[601px]:w-full max-[601px]:min-w-0`} type="submit" disabled={busy || !name.trim()}>
        {busy ? 'Agregando…' : 'Agregar a la lista'}
      </button>
      <datalist id="grocery-history">
        {historyNames.map((historyName) => (
          <option value={historyName} key={historyName} />
        ))}
      </datalist>
    </form>
  );
}

function IntakeItemRow({
  item,
  busy,
  checked,
  saving,
  onDone,
}: {
  item: GroceryItem;
  busy: boolean;
  checked: boolean;
  saving: boolean;
  onDone: (id: string, at?: TapPoint) => MaybeResult;
}) {
  return (
    <li className="flex min-w-0 items-center gap-2 border-t border-t-line-soft py-2 first:border-t-0 first:pt-0 max-[431px]:flex-wrap">
      <div className="grid min-w-0 flex-[1_1_190px] gap-0.5">
        <strong className="font-display text-[15px] font-semibold text-ink">{item.name}</strong>
        {item.qty_note ? <span className="text-[12px] text-ink-2">{item.qty_note}</span> : null}
        <small className="block text-[12px] leading-[1.35] text-ink-2">{requesterLine(item)}</small>
      </div>
      <label className="flex min-h-11 min-w-0 flex-none cursor-pointer items-center gap-2 text-[14px] text-ink">
        <input
          type="checkbox"
          className={`${CHECKBOX} ${CHECKBOX_PHONE}`}
          checked={checked}
          disabled={busy}
          data-grocery-done={item.id}
          aria-label={`Marcar ${item.name}`}
          data-saving={saving ? '' : undefined}
          // The change event is the click's own, so its point is where the finger landed (none for a key press). That
          // point tells a second tap at the same spot from a tap on the row that slid up under it (ISC-63).
          onChange={(event) => void onDone(item.id, tapPoint(event?.nativeEvent as MouseEvent | undefined))}
        />
      </label>
    </li>
  );
}

function IntakeGroup({
  items,
  pending,
  ticked,
  saving,
  onDone,
}: {
  items: GroceryItem[];
  pending: string | null;
  ticked: ReadonlySet<string>;
  saving: (id: string) => boolean;
  onDone: (id: string, at?: TapPoint) => MaybeResult;
}) {
  return (
    <section className={`${CARD} mt-4`}>
      <ul className="m-0 list-none p-0">
        {items.map((item) => (
          <IntakeItemRow
            item={item}
            busy={pending !== null}
            checked={ticked.has(item.id) || pending === `done:${item.id}`}
            saving={saving(item.id)}
            onDone={onDone}
            key={item.id}
          />
        ))}
      </ul>
    </section>
  );
}

export function GroceryUnavailable({
  loaded,
  notice,
  onRetry,
}: {
  loaded: boolean;
  notice: string | null;
  onRetry: () => void;
}) {
  return (
    <main className={PAGE}>
      <Masthead title="Compras" sub="La lista de la familia" />
      <div className={STACK}>
        {loaded ? (
          <section className={`${CARD} grid gap-3`} role="alert">
            <p className="m-0 text-[13px] leading-[1.5] text-ink-2">{notice ?? 'No se pudo abrir la lista de compras.'}</p>
            <button className={`${ACTION} w-full`} type="button" onClick={onRetry}>
              Inténtalo de nuevo
            </button>
          </section>
        ) : (
          <p className="mx-0 mt-4 mb-0 text-center text-[13px] text-on-bg-2" role="status">Reuniendo la lista…</p>
        )}
      </div>
    </main>
  );
}

export function GroceryView({
  state,
  pending,
  notice,
  onAddItem,
  onDoneItem,
  ticked = NONE,
  saving = NOT_SAVING,
}: GroceryViewProps) {
  return (
    <main className={PAGE}>
      <Masthead title="Compras" sub="La lista de la familia" />
      <div className={STACK}>
        {notice ? <p ref={(el) => placeNotice(el)} className="page-notice" role="status">{notice}</p> : null}

        <section aria-labelledby="grocery-intake-heading">
          <h2
            className="m-0 mb-3 font-display text-[12px] font-semibold tracking-(--track) text-on-accent max-[1100px]:text-[11px] max-[1100px]:font-normal max-[1100px]:uppercase max-[1100px]:text-on-bg-3"
            id="grocery-intake-heading"
          >LA ENTRADA</h2>
          <div className="mb-(--section-gap) grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
            <ItemAddForm
              historyNames={state.history_names}
              busy={pending === 'add-item'}
              onAdd={onAddItem}
            />
          </div>
          {state.items.length > 0 ? (
            <IntakeGroup
              items={state.items}
              pending={pending}
              ticked={ticked}
              saving={saving}
              onDone={onDoneItem}
            />
          ) : (
            <section className={`${CARD} m-0 text-[13px] leading-[1.5]`}>
              No hay nada esperando en la lista.
            </section>
          )}
        </section>
      </div>
    </main>
  );
}

export function Grocery({ me: _me }: { me: Person }) {
  const [state, setState] = useState<GroceryState | null>(() => kept(() => api.groceryState()) ?? null);
  const [loaded, setLoaded] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // The check-off is a tick (smooth pass, CONTRACT.md §11): one guard, one key per item, so only the box tapped shows the
  // cue and a second tap at the same spot sends nothing. Groceries is the one tick that runs ahead of the server (ISA
  // Decisions 2026-11-13 07:50): the box shows checked at the tap, and `ticked` holds those items until the list is read.
  const [ticked, setTicked] = useState<ReadonlySet<string>>(() => new Set());
  const [, rerender] = useState(0);
  const mounted = useRef(true);
  const reads = useRef(0);
  // Every save here (a check-off, an added item) is counted, and every read of the list lands through landList: the
  // newest read wins (`reads`), and an answer to a read sent before a later save is read again (fix6; live, the shared
  // `pending` kept the add and a check-off's refresh apart).
  const saves = useRef(0);
  const [guard] = useState(() => new TickGuard(() => { if (mounted.current) rerender((n) => n + 1); }, { serial: true }));
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  /** Every read of the list on this screen (the first load and its retry, an add's refresh, a tick's re-read) takes a
   *  ticket here and lands through landList: one order for all of them (fix6). */
  function beginRead(): ListRead {
    return { n: ++reads.current, at: saves.current };
  }

  /** Lands a list read: the newest read wins, so one begun before another is never applied over it; and an answer to
   *  a read sent before a later save is read again first (readSince). Whatever list lands hands the checked-ahead
   *  paint over (a tick whose row went is dropped). False when a newer read took its place. */
  async function landList(read: ListRead, answer: GroceryState): Promise<boolean> {
    const next = saves.current === read.at ? answer : await readSince(saves, () => api.groceryState());
    if (!mounted.current || read.n !== reads.current) return false;
    setState(next);
    setTicked((held) => new Set([...held].filter((id) => next.items.some((item) => item.id === id))));
    return true;
  }

  /** Reads the list after a tick. The tick's own words stay on screen: only a read after a saved tick takes the message
   *  away (`saved`). */
  async function reread(saved: boolean): Promise<void> {
    const read = beginRead();
    try {
      if (!(await landList(read, await api.groceryState()))) return;
      if (saved) setNotice(null);
    } catch (error) {
      if (!mounted.current || read.n !== reads.current) return;
      if (isRefusal(error)) setState(null);
      if (saved) setNotice(`El cambio se guardó, pero no se pudo actualizar la lista de compras. ${errorMessage(error)}`);
    } finally {
      if (mounted.current) setLoaded(true);
    }
  }

  async function checkOff(id: string, at?: TapPoint): Promise<void> {
    await guard.run({
      key: `grocery:done:${id}`,
      type: 'grocery',
      at,
      ahead: {
        paint: () => setTicked((held) => new Set(held).add(id)),
        unpaint: () => setTicked((held) => { const next = new Set(held); next.delete(id); return next; }),
      },
      write: async () => { const done = await api.checkOffGroceryItem(id); saveLanded(saves); return done; },
      // Told after the key is free: say so in plain words, and read the list again in case the save landed.
      failed: (message) => {
        if (!mounted.current) return;
        setNotice(message);
        void reread(false);
      },
      // Saved: the list is read again while the box still saves and still shows checked, so it is never free on a row
      // the screen still draws from before the save. The read hands the paint over (reread drops a tick whose row went).
      landed: () => reread(true),
    });
  }

  async function load(): Promise<boolean> {
    setLoaded(false);
    setNotice(null);
    const read = beginRead();
    try {
      await landList(read, await api.groceryState());
      return true;
    } catch (error) {
      if (read.n !== reads.current) return false;
      if (isRefusal(error)) setState(null);     // a refused list comes down; any other failure keeps it (ISC-94, ISC-36)
      setNotice(errorMessage(error));
      return false;
    } finally {
      setLoaded(true);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function run(key: string, action: () => Promise<unknown>): Promise<boolean> {
    if (pending !== null) return false;
    setPending(key);
    setNotice(null);
    try {
      await action();
      saveLanded(saves);
    } catch (error) {
      setNotice(errorMessage(error));
      setPending(null);
      setLoaded(true);
      return false;
    }

    const read = beginRead();
    try {                  // the list stays on screen; every checkbox stays disabled until the refresh settles
      const next = await api.groceryState();
      // Only a list that lands takes the words down: a refresh a newer read overtook (a tick's, after its failure) leaves
      // that tick's words where they are (fix10).
      if (await landList(read, next)) setNotice(null);
    } catch (error) {
      if (read.n === reads.current) {
        if (isRefusal(error)) setState(null);
        setNotice(
          `El cambio se guardó, pero no se pudo actualizar la lista de compras. ${errorMessage(error)}`,
        );
      }
    } finally {
      setPending(null);
      setLoaded(true);
    }
    return true;
  }

  if (!state) {
    return (
      <GroceryUnavailable
        loaded={loaded}
        notice={notice}
        onRetry={() => void load()}
      />
    );
  }

  return (
    <GroceryView
      state={state}
      pending={pending}
      notice={notice}
      ticked={ticked}
      saving={(id) => guard.saving(`grocery:done:${id}`)}
      onAddItem={(name, qtyNote) => run('add-item', () => api.addGroceryItem(name, qtyNote))}
      onDoneItem={(id, at) => checkOff(id, at)}
    />
  );
}
