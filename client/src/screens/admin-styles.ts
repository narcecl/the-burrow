/**
 * Utilidades del Escritorio del Guardián. El escritorio va sobre el fondo
 * (--on-*); cada área de trabajo pinta su tarjeta crema (--ink*).
 * Los botones .ad-button, los campos (input, select, textarea), las casillas y
 * el foco siguen en app.css. Las clases ad-* quedan como ganchos.
 */

const CARD = 'card ad-card grid min-w-0 text-ink';
const H2 = 'm-0 font-display font-normal text-ink';
const PHONE_LAST = 'max-[1100px]:[&>:last-child]:mb-0';
const ROW = 'gap-3 py-3 [border-top:1px_solid_var(--line-soft)] first:[border-top:0]';
const HEAD = 'flex [align-items:end] justify-between gap-3.5 px-0.5 pt-0 pb-0.5 max-[1100px]:px-0 max-[621px]:flex-col max-[621px]:items-stretch';
const ROW_TEXT = '[&_p]:mt-[3px] [&_p]:mx-0 [&_p]:mb-0 [&_p]:block [&_p]:text-[12px] [&_p]:text-ink-2';

export const AD = {
  areas:
    'ad-areas mx-auto mt-1.5 mb-5 flex min-w-0 snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain pb-2 [border-bottom:1px_solid_var(--on-bg-3)] ' +
    'min-[900px]:grid min-[900px]:grid-cols-[repeat(auto-fit,minmax(170px,1fr))] min-[900px]:overflow-x-visible ' +
    'min-[1100px]:grid-cols-4 min-[1340px]:grid-cols-6',
  area:
    'ad-area min-h-[62px] [flex:0_0_calc((100%-8px)/2)] cursor-pointer snap-start rounded-(--radius-sm) bg-transparent px-[9px] py-2.5 text-left font-display text-on-bg-2 [border:1px_solid_var(--on-bg-3)] ' +
    'max-[1100px]:basis-[calc((100%-16px)/2.4)] min-[900px]:min-w-0 min-[900px]:last:col-span-full min-[1100px]:last:col-auto min-[1100px]:grid min-[1100px]:[align-content:center] ' +
    'aria-pressed:bg-surface aria-pressed:[border-color:var(--line)] aria-pressed:text-accent-ink aria-pressed:underline aria-pressed:underline-offset-[.2em] ' +
    'min-[1100px]:aria-pressed:px-[7px] min-[1100px]:aria-pressed:py-2 min-[1100px]:aria-pressed:[border:3px_double_var(--gold-ink)] min-[1100px]:aria-pressed:text-ink min-[1100px]:aria-pressed:no-underline ' +
    '[&_span]:block [&_span]:text-[12px] [&_span]:tracking-[.04em] [&_span]:whitespace-nowrap ' +
    '[&_small]:mt-1 [&_small]:block [&_small]:min-h-[2.6em] [&_small]:text-[11px] [&_small]:leading-[1.3] [&_small]:tracking-[.12em] [&_small]:text-balance [&_small]:text-on-bg-3 [&_small]:uppercase ' +
    'min-[1100px]:[&_small]:min-h-0 aria-pressed:[&_small]:text-ink-2 ' +
    'min-[1100px]:aria-pressed:[&_span]:font-bold min-[1100px]:aria-pressed:[&_span]:underline min-[1100px]:aria-pressed:[&_span]:underline-offset-[.2em]',
  work: 'ad-work mx-auto w-full min-w-0',

  section: 'ad-section grid min-w-0 gap-3.5',
  head: `ad-section-head ${HEAD}`,
  headLabel: 'label mb-1! text-on-bg-3!',
  headTitle: 'm-0 font-display text-[clamp(20px,5vw,30px)] font-normal text-on-bg',
  notice: 'ad-notice m-0 text-center text-[13px] text-on-accent',

  card: `${CARD} gap-3.5 ${PHONE_LAST}`,
  cardTitle: 'ad-card-title flex justify-between gap-3 [align-items:start]',
  h2: `${H2} text-[19px]`,
  cardLabel: 'label min-[1100px]:-mb-1.5!',
  roster: `${CARD} ad-roster gap-0 p-(--card-padding)! ${PHONE_LAST}`,
  form: `${CARD} ad-form [align-items:start] gap-3.5 min-[1100px]:[&>button]:justify-self-start ${PHONE_LAST}`,
  confirm: `${CARD} ad-confirm gap-3.5 [border-color:var(--accent)]! ${PHONE_LAST}`,
  reveal: `${CARD} ad-reveal gap-3.5 [border:4px_double_var(--gold)]! ${PHONE_LAST}`,
  close: 'ad-close grid size-[38px] flex-none cursor-pointer place-items-center rounded-[50%] bg-transparent p-0 text-ink-2 [border:1px_solid_var(--line-soft)] [&_svg]:size-[18px]!',
  confirmCopy: 'ad-confirm-copy m-0 text-[14px] leading-[1.55] text-ink-2',
  actions: 'ad-actions flex flex-wrap items-center gap-2 max-[1100px]:[&>:is(button,a)]:flex-auto',
  empty: 'm-0! p-4 text-center text-[16px]! leading-normal text-ink-2!',

  guestSection: `${CARD} ad-guest-section mt-0 gap-2.5 ${PHONE_LAST}`,
  guestHead: `ad-guest-head ${HEAD}`,
  guestLabel: 'label mb-1! text-ink-2!',
  guestTitle: `${H2} text-[clamp(19px,4vw,25px)]`,
  guestNote: 'm-0 mt-1 text-[12px] text-ink-2',
  guestRoster: 'ad-roster gap-0 p-(--card-padding) max-[1100px]:p-0',

  person:
    'ad-person flex min-h-[60px] w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-0.5 py-[9px] text-left font-body text-ink [border-bottom:1px_solid_var(--line-soft)] last:[border-bottom:0] ' +
    'aria-pressed:[&_strong]:text-accent-ink aria-pressed:[&_strong]:underline aria-pressed:[&_strong]:underline-offset-[.2em]',
  personGlyph: 'ad-person-glyph grid size-[38px] flex-none place-items-center rounded-[50%] bg-surface-3 text-[19px] [border:1px_solid_var(--line-soft)]',
  personCopy:
    'ad-person-copy min-w-0 flex-1 [&_strong]:block [&_strong]:font-display [&_strong]:text-[15px] [&_strong]:font-normal [&_strong]:text-ink ' +
    '[&_small]:mt-[3px] [&_small]:block [&_small]:text-[12px] [&_small]:text-ink-2 max-[1100px]:[&_small]:text-pretty',
  state: 'ad-state flex-none rounded-[999px] px-2 py-1 font-display text-[11px] tracking-[.12em] uppercase [border:1px_solid_var(--line-soft)] text-ink-2',
  stateWarn: 'ad-state ad-state-warn flex-none rounded-[999px] px-2 py-1 font-display text-[11px] tracking-[.12em] uppercase [border:1px_solid_var(--accent)] text-accent-ink',

  fields: 'ad-fields grid grid-cols-2 gap-3 min-[900px]:grid-cols-4',
  field:
    'ad-field grid min-w-0 gap-[5px] font-display text-[11px] tracking-[.13em] text-ink-2 uppercase ' +
    '[&>small]:[font:12px/1.5_var(--body)] [&>small]:tracking-normal [&>small]:text-ink-2 [&>small]:normal-case',
  fieldWide: 'ad-field-wide col-[1/-1]',
  secret: 'ad-secret block max-w-full rounded-(--radius-sm) bg-surface-3 p-[13px] text-center font-display text-[22px] tracking-[.08em] wrap-anywhere text-accent-ink select-all [border:1px_dashed_var(--line)]',
  token: 'ad-secret ad-token block max-w-full rounded-(--radius-sm) bg-surface-3 p-[13px] text-left font-display text-[13px] tracking-[.08em] wrap-anywhere text-accent-ink select-all [border:1px_dashed_var(--line)]',

  list: 'grid gap-0',
  session: `ad-session flex items-center justify-between ${ROW} max-[621px]:flex-col max-[621px]:items-stretch [&>button]:flex-none`,
  sessionCopy: `ad-session-copy min-w-0 flex-1 ${ROW_TEXT} [&_small]:mt-[3px] [&_small]:block [&_small]:text-[12px] [&_small]:text-ink-2`,
  rowTitle: `${H2} text-[15px]`,
  filters:
    'ad-filters grid [grid-template-columns:1fr] gap-2.5 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_120px_auto] min-[900px]:[align-items:end] ' +
    'min-[1100px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_120px_11rem] min-[1100px]:gap-3',
  logRow:
    `ad-log-row grid grid-cols-[minmax(0,1fr)] justify-between [align-items:start] ${ROW} ` +
    'min-[900px]:grid-cols-[minmax(220px,1fr)_minmax(120px,.6fr)_minmax(240px,1.2fr)] min-[1100px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_120px_11rem] min-[1100px]:[&>:nth-child(3)]:col-[3/-1] ' +
    '[&>div]:min-w-0 [&>div]:flex-1 [&_strong]:block [&_strong]:font-display [&_strong]:text-[12px] [&_strong]:font-normal [&_strong]:text-ink ' +
    '[&_small]:mt-[3px] [&_small]:block [&_small]:text-[12px] [&_small]:text-ink-2 [&_p]:m-0 [&_p]:text-[12px] [&_p]:text-ink-2 ' +
    '[&_code]:max-w-full [&_code]:text-[12px] [&_code]:wrap-anywhere [&_code]:text-ink-2',
  tokenRow:
    `ad-token-row flex justify-between [align-items:start] ${ROW} [&>div]:min-w-0 [&>div]:flex-1 ${ROW_TEXT} ` +
    '[&_ul]:m-0 [&_ul]:mt-[7px] [&_ul]:flex [&_ul]:flex-wrap [&_ul]:gap-[5px] [&_ul]:p-0 [&_ul]:[list-style:none] ' +
    '[&_li]:rounded-[999px] [&_li]:px-[7px] [&_li]:py-[3px] [&_li]:text-[12px] [&_li]:text-ink-2 [&_li]:[border:1px_solid_var(--line-soft)]',

  scopes: 'ad-scopes m-0 grid [grid-template-columns:1fr] gap-[7px] rounded-(--radius-sm) p-3 [border:1px_solid_var(--line-soft)] min-[900px]:grid-cols-2',
  guestGrants: 'ad-guest-grants [&_label>span]:grid [&_label>span]:gap-0.5 [&_small]:text-[12px] [&_small]:text-ink-2',
  legend: 'px-[5px] py-0 font-display text-[11px] tracking-[.13em] text-ink-2 uppercase',
  scope: 'flex min-h-(--tap-target) items-center gap-2 text-[12px] text-ink-2 max-[1100px]:text-pretty',
  standing:
    'ad-guest-standing flex items-center justify-between gap-3 rounded-(--radius-sm) bg-surface-2 p-3 [border:1px_solid_var(--line-soft)] max-[621px]:flex-col max-[621px]:items-stretch ' +
    '[&>div]:grid [&>div]:gap-[3px] [&>div]:text-ink-2 [&_strong]:font-display [&_strong]:text-[12px] [&_strong]:font-normal [&_strong]:text-ink [&_small]:text-[12px] [&_small]:text-ink-2',

  activityNote: 'ad-activity-note m-0 mb-4 max-w-[68ch] text-[13px] leading-normal text-on-bg-2',
  activityPeople: 'ad-activity-people grid grid-cols-2 gap-4 max-[761px]:[grid-template-columns:1fr] [&>.meta]:text-on-bg-2!',
  activityPerson: `${CARD} ad-activity-person gap-3.5 ${PHONE_LAST} [&>header]:mb-3 [&>header]:flex [&>header]:items-center [&>header]:gap-2`,
  weeks: 'ad-activity-weeks grid gap-2',
  week: 'ad-activity-week grid min-w-0 grid-cols-[48px_minmax(0,1fr)_24px] items-center gap-2 text-[12px] text-ink-2 [&_strong]:text-right [&_strong]:text-ink',
  track:
    'ad-activity-track h-[9px] overflow-clip rounded-(--radius-pill) bg-surface-3 [border:1px_solid_var(--line-soft)] ' +
    '[&_i]:block [&_i]:h-full [&_i]:w-(--ad-activity-fill) [&_i]:[border-radius:inherit] [&_i]:bg-accent',
  mix:
    'ad-activity-mix m-0 mt-4 flex flex-wrap gap-2 pt-3 pr-0 pb-0 pl-0 [list-style:none] [border-top:1px_solid_var(--line-soft)] ' +
    '[&_li]:[flex:1_1_112px] [&_li]:text-[12px] [&_li]:text-ink-2 [&_strong]:block [&_strong]:font-display [&_strong]:text-[16px] [&_strong]:font-normal [&_strong]:text-ink',
  activityLog: `${CARD} ad-activity-log mt-4 gap-3.5 ${PHONE_LAST}`,
  feed:
    'ad-activity-feed m-0 grid gap-0 p-0 [list-style:none] ' +
    '[&_li]:grid [&_li]:min-w-0 [&_li]:grid-cols-[28px_minmax(0,1fr)_auto] [&_li]:items-center [&_li]:gap-2 [&_li]:py-3 [&_li]:text-ink [&_li]:[border-bottom:1px_solid_var(--line-soft)] [&_li:last-child]:[border-bottom:0] ' +
    '[&_p]:m-0 [&_p]:min-w-0 [&_p]:wrap-anywhere [&_time]:text-right [&_time]:text-[12px] [&_time]:text-ink-2 ' +
    'max-[761px]:[&_li]:grid-cols-[28px_minmax(0,1fr)] max-[761px]:[&_time]:col-start-2 max-[761px]:[&_time]:text-left',
};
