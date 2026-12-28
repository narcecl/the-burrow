/** Utilidades de las páginas de Tareas del portal. Las piezas que la pared o el Modo Zona
 *  reutilizan (filas, casillas, campos, botones que la pared agranda) siguen en tasks.css. */
const FOCUS = 'focus-visible:outline-3 focus-visible:outline-accent-ink focus-visible:outline-offset-3';
const ROW = `flex w-full min-h-11 cursor-pointer [align-items:start] px-0 py-[6px] [border:0] rounded-(--radius-sm) [background:none] text-ink [font:inherit] text-start wrap-anywhere ${FOCUS}`;
const TITLE = 'page-title text-[28px]! leading-[1.15]! text-start! m-0!';
const UNDER_NAME = 'min-[1100px]:col-start-1 min-[1100px]:row-start-2 min-[1100px]:[justify-self:start]';

export const TK = {
  familyPage: 'tasks-page tasks-family-page flex min-w-0 flex-col gap-4',
  content: 'tasks-family-content flex min-w-0 flex-col gap-4',
  heading: 'tasks-family-heading mb-4 flex flex-col gap-2',
  cards: 'tasks-family-cards grid min-w-0 gap-4 min-[1100px]:grid-cols-[repeat(2,minmax(0,1fr))]',
  familyCard: 'card tasks-family-card flex min-w-0 flex-col gap-3 p-4! text-ink! no-underline wrap-anywhere [&:hover]:[border-color:var(--accent-ink)]!',
  person: `tasks-family-person flex items-center gap-2 [border-bottom:1px_solid_var(--line-soft)] pb-3 text-ink no-underline ${FOCUS}`,
  glyph: 'tasks-family-glyph flex-none text-[30px] leading-none',
  personName: 'm-0 text-ink [font:400_26px/1.2_var(--display)] [.tasks-family-person:hover_&]:underline',
  count: 'tasks-family-count ml-auto text-end text-[14px] text-ink-2',
  finished: 'tasks-family-finished m-0 text-[17px]',
  section: 'tasks-family-section grid gap-2 [grid-template-columns:52px_minmax(0,1fr)] max-[1100px]:[grid-template-columns:68px_minmax(0,1fr)] min-[1100px]:[align-items:first_baseline]',
  sectionLabel: 'label text-[11px]! tracking-[.07em]! max-[1100px]:tracking-(--track)! mt-[3px]! mx-0! mb-0! min-[1100px]:m-0!',
  list: 'm-0 flex min-w-0 flex-col gap-3 p-0 [list-style:none]',
  row: `tasks-family-row flex-col gap-[6px] ${ROW} min-[1100px]:grid min-[1100px]:[grid-template-columns:minmax(0,1fr)_auto] min-[1100px]:[align-items:baseline] min-[1100px]:gap-x-3 min-[1100px]:gap-y-1`,
  openRow: `tasks-family-row tasks-family-open-row flex-row gap-2 ${ROW} [&:hover]:underline [&:hover]:underline-offset-[3px]`,
  task: 'tasks-family-task flex items-baseline justify-between gap-2 text-[17px] leading-[1.25] [.tasks-family-row:hover_&]:underline [.tasks-family-row:hover_&]:underline-offset-[3px] min-[1100px]:col-start-1 min-[1100px]:row-start-1',
  streak: `tasks-family-streak inline-flex items-center gap-1 [border:1px_solid_var(--gold-ink)] rounded-(--radius) bg-surface-3 px-[10px] py-[5px] text-[18px] font-bold leading-[1.25] text-ink ${UNDER_NAME}`,
  noStreak: `tasks-family-no-streak text-[14px] text-ink-2 ${UNDER_NAME}`,
  parts: 'tasks-family-parts mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[13px] leading-[1.4] text-ink-2 min-[1100px]:col-start-2 min-[1100px]:row-start-1 min-[1100px]:[justify-content:end] min-[1100px]:mt-0',
  openItem: 'tasks-family-open flex gap-2 text-[17px] leading-[1.25]',
  openPart: 'mt-1 block text-[13px] text-ink-2',
  dialog: 'card tasks-family-dialog flex min-h-0 w-[min(660px,100%)] max-h-[calc(100dvh-24px)] flex-col p-0! text-ink! max-[1100px]:max-h-[calc(100dvh-24px-env(safe-area-inset-top)-env(safe-area-inset-bottom))]',
  dialogHead: 'tasks-family-dialog-head flex flex-none items-center justify-between gap-2 [border-bottom:1px_solid_var(--line-soft)] px-4 py-3',
  dialogTitle: 'm-0 text-ink [font:400_22px/1.2_var(--display)]',
  dialogBody: 'tasks-family-dialog-body min-h-0 overflow-y-auto overscroll-contain [touch-action:pan-y] px-4 pt-3 pb-4 min-[1100px]:[scrollbar-width:thin] min-[1100px]:[scrollbar-color:var(--line)_var(--surface)]',

  next: 'card tasks-next flex flex-col [align-items:start] gap-2',
  nextTitle: TITLE,
  allDone: 'card tasks-next tasks-all-done flex flex-row flex-wrap [align-items:baseline] gap-2',
  allDoneTitle: `${TITLE} max-[1100px]:leading-[normal]!`,
  allDoneTick: 'text-[24px] leading-none text-accent-ink max-[1100px]:text-[28px] max-[1100px]:leading-[normal]',

  week: 'tasks-week grid gap-1 [grid-template-columns:repeat(7,minmax(0,1fr))] max-[361px]:gap-[2px]',
  toggle: 'tasks-toggle flex min-h-11 items-center justify-between gap-3 text-ink [&_small]:block [&_small]:text-[12px] [&_small]:text-ink-2 [&_input]:h-[26px] [&_input]:w-[26px] [&_input]:flex-none [&_input]:[accent-color:var(--accent)]',

  recordScroll: 'tasks-record-scroll max-w-full overflow-x-auto [touch-action:pan-x_pan-y]',
  table: 'text-[12px] text-ink [border-collapse:separate] [border-spacing:2px]',
  dayHead: 'min-w-12 px-1 py-[2px] font-normal',
  taskHead: 'sticky left-0 z-[1] min-w-[100px] max-w-[120px] bg-surface px-1 py-[2px] text-start font-normal text-ink wrap-anywhere [&_small]:block [&_small]:text-ink-2',
};
