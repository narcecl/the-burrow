/** Utilidades de la página de Cena. Texto de 20 px o más, controles de 64 px o más. */
const INHERIT = '[font-family:inherit] [line-height:inherit]';
const ROW = 'dinner-row border-solid border-surface-3 [border-width:0_0_1.5px] last:border-b-0';
const TONIGHT = '-mx-[10px] my-0 w-[calc(100%+20px)] rounded-[12px] bg-surface-2 px-[10px] [box-shadow:inset_0_0_0_3px_var(--accent)]';
const OPEN = `dinner-open flex min-h-[76px] items-center gap-3 py-[6px] [border:0] ${INHERIT} [font-size:inherit] [font-weight:inherit] text-left text-ink disabled:opacity-60`;
const CHIP = `dinner-chip min-h-[64px] min-w-[64px] max-w-full rounded-(--radius-pill) px-4 py-0 [border:2px_solid_var(--gold)] ${INHERIT} text-[21px] wrap-anywhere disabled:opacity-60`;

export const DN = {
  page: 'wall-settings dinner-page grid gap-[14px] px-(--page-gutter) pt-2 pb-6 text-on-bg',
  bar: 'dinner-bar flex min-w-0 items-center gap-[14px]',
  back: `dinner-back min-h-[64px] min-w-[64px] flex-none rounded-(--radius-pill) px-4 py-0 [border:2px_solid_var(--gold)] bg-surface ${INHERIT} text-[20px] font-semibold text-ink`,
  title: 'dinner-title min-w-0',
  h1: 'm-0 text-[32px] leading-[1.1] text-on-bg',
  subtitle: 'mx-0 mt-[2px] mb-0 text-[20px] italic text-on-bg-2',
  problem: 'dinner-problem m-0 rounded-(--radius) bg-surface px-4 py-3 text-[20px] leading-[1.3] text-ink [border:2px_solid_var(--accent)]',
  loading: 'dinner-loading m-0 text-[20px] italic text-on-bg-2',
  days: 'dinner-days m-0 rounded-(--radius) bg-surface px-4 py-1 text-ink [box-shadow:var(--shadow-sm)] [list-style:none]',
  row: ROW,
  editing: `${ROW} dinner-editing flex items-start gap-3 px-0 pt-[10px] pb-3`,
  editingTonight: `${ROW} dinner-editing flex items-start gap-3 pt-[10px] pb-3 ${TONIGHT}`,
  open: `${OPEN} w-full [background:none] px-0`,
  openTonight: `${OPEN} ${TONIGHT}`,
  tile: 'dinner-tile w-16 flex-none text-center leading-[1.1]',
  weekday: 'block text-[20px] font-bold not-italic uppercase tracking-[.12em] text-gold-ink',
  date: 'block text-[28px] font-semibold',
  text: 'dinner-text grid min-w-0 flex-1 gap-[2px]',
  dish: 'text-[23px] font-semibold leading-[1.15] wrap-anywhere',
  none: 'dinner-none text-[22px] italic text-ink-2',
  tonight: 'dinner-tonight rounded-[6px] bg-accent px-2 py-[1px] text-[20px] font-bold uppercase tracking-[.14em] text-on-accent [justify-self:start]',
  pat: 'dinner-pat flex items-center gap-[6px] text-[20px] text-ink-2',
  patDot: 'h-[18px] w-[18px] flex-none rounded-full bg-gold [box-shadow:0_0_0_1.5px_var(--gold-ink)]',
  change: 'dinner-change flex-none text-[20px] font-semibold text-accent-ink',
  form: 'dinner-form grid min-w-0 flex-1 gap-[10px]',
  field: 'dinner-field grid gap-1 text-[20px] text-ink-2',
  input: `min-h-[64px] rounded-[12px] px-3 py-0 [border:2px_solid_var(--gold)] bg-surface ${INHERIT} [font-weight:inherit] text-[23px] text-ink`,
  chips: 'dinner-chips flex flex-wrap gap-2',
  actions: 'dinner-actions flex flex-wrap gap-2 [justify-content:flex-end]',
  chip: `${CHIP} bg-surface-2 text-ink [font-weight:inherit]`,
  done: `${CHIP} dinner-done border-line! bg-accent font-bold text-on-accent`,
};
