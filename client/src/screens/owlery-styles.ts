/**
 * Utilidades del Correo de Búhos: buzón, elección de búho, carta, cofre y
 * enviadas. El papel de las cartas (LayeredLetter y la voz), el lienzo de
 * redactar y el panel de la cocina siguen en app.css y owlery-canvas.css.
 * Las clases ow-* quedan como ganchos.
 */

const SHEET = 'bg-surface text-ink [border:var(--border)_solid_var(--line)] rounded-(--radius) [box-shadow:var(--shadow)]';
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus-visible:outline-solid';
const FOCUS_GROUND = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-accent focus-visible:outline-solid';
const TAP = 'max-[1100px]:min-h-11';
const CAPS = 'font-display uppercase';
const WAX =
  'ow-wax flex flex-none items-center justify-center font-display text-surface [border-radius:47%_53%_50%_50%/52%_46%_54%_48%] ' +
  '[background:radial-gradient(circle_at_34%_28%,var(--wax-hi),transparent_42%),radial-gradient(circle_at_70%_80%,var(--wax-lo),transparent_58%),var(--accent)] ' +
  '[box-shadow:0_2px_3px_var(--wax-lo),inset_0_0_0_2px_var(--wax-lo)]';
const SEAL = `ow-seal-button flex-none cursor-pointer rounded-(--radius-sm) ${CAPS} tracking-[.14em] [border:1px_solid_var(--accent)] ${FOCUS}`;
const BIG_SEAL = `${SEAL} w-full bg-accent p-3.5 text-[12px] text-surface`;
const PHONE_SEND = 'max-[1100px]:enabled:[border:0]! max-[1100px]:rounded-(--radius-sm)! max-[1100px]:[box-shadow:none]!';

export const OW = {
  mailbox:
    'ow-mailbox grid [grid-template-columns:1fr] gap-4 [align-items:start] min-[900px]:[grid-template-columns:1fr_1fr] ' +
    'min-[1100px]:block min-[1100px]:columns-2 min-[1100px]:gap-x-4 ' +
    'min-[1100px]:[&>.ow-column:first-child]:contents min-[1100px]:[&>.ow-column:first-child>*]:break-inside-avoid min-[1100px]:[&>.ow-column:first-child>*]:[margin:0_0_12px]! ' +
    'min-[1100px]:[&>.ow-column:last-child]:break-inside-avoid min-[1100px]:[&>.ow-column:last-child]:[margin:0_0_12px]!',
  column: 'ow-column grid gap-3 [align-content:start]',
  owlrow: `ow-owlrow flex items-center gap-[13px] px-3.5 py-[11px] ${SHEET} [&>div]:min-w-0 min-[1100px]:p-(--card-padding)`,
  ring:
    'ow-ring relative flex size-14 flex-none items-center justify-center rounded-[50%] bg-surface-2 text-gold-ink [border:2px_solid_var(--line)] ' +
    '[box-shadow:inset_0_0_0_3px_var(--surface),inset_0_0_0_4px_var(--line-soft)] [&_svg]:size-10 ' +
    'data-[care~=hungry]:text-accent-ink data-[care~=ruffled]:[&_svg]:[transform:rotate(-6deg)]',
  careBadge: 'ow-care-badge absolute -right-[5px] -bottom-1 grid min-h-[18px] min-w-[18px] place-items-center rounded-[999px] bg-surface p-0.5 text-[12px] leading-none [border:1px_solid_var(--line)]',
  name: 'ow-name font-display text-[18px] text-ink wrap-anywhere',
  status: 'ow-status text-[12px] text-ink-2 [&_b]:font-normal [&_b]:text-gold-ink',

  care: 'ow-care card grid min-w-0 gap-2.5 text-ink-2! wrap-anywhere',
  careStatus: 'ow-care-status m-0 font-display text-[16px] leading-[1.35] text-ink-2',
  careError: 'ow-error m-0 text-[12px] text-ink-2',
  careActions:
    'ow-care-actions grid grid-cols-2 gap-2 [&_.cta]:min-h-11! [&_.cta]:min-w-0! ' +
    '[&_.cta:focus-visible]:outline-2! [&_.cta:focus-visible]:outline-offset-2! [&_.cta:focus-visible]:outline-accent!',
  careLine: 'm-0 text-[12px] leading-[1.45] text-ink-2',
  shelf: 'ow-care-shelf min-w-0',
  shelfLabel: 'label text-ink-2!',
  trinkets:
    'ow-trinkets m-0 grid grid-cols-2 gap-2 p-0 [list-style:none] min-[1100px]:auto-rows-[1fr] ' +
    '[&_li]:flex [&_li]:min-h-11 [&_li]:max-w-full [&_li]:min-w-11 [&_li]:[flex:1_1_148px] [&_li]:items-center [&_li]:gap-2 [&_li]:px-[9px] [&_li]:py-[7px] ' +
    '[&_li]:text-[12px] [&_li]:leading-[1.35] [&_li]:text-ink-2 [&_li]:wrap-anywhere [&_li]:[border:1px_solid_var(--line-soft)] ' +
    '[&_small]:block [&_small]:text-[12px] [&_small]:font-normal [&_small]:text-ink-2 ' +
    '[&>.ow-trinket-next]:opacity-55 max-[1100px]:[&>.ow-trinket-next]:col-[1/-1]',
  trinketLabel: 'ow-trinket-label text-[19px] font-bold text-ink',

  flight:
    'ow-flight flex items-center gap-[13px] rounded-(--radius) px-3.5 py-3 text-[13.5px] leading-[1.45] text-on-bg-2 [border:1px_dashed_var(--on-bg-3)] ' +
    '[&_.ow-fly]:w-[62px] [&_.ow-fly]:flex-none [&_.ow-fly]:text-on-accent [&_.ow-fly]:[animation:ow-bob_2.8s_ease-in-out_infinite] motion-reduce:[&_.ow-fly]:[animation:none] ' +
    '[&_span]:block [&_span]:text-[12px] [&_span]:text-on-bg-3',
  flightOut:
    'ow-flight ow-outbound-flight flex items-center justify-center gap-[13px] rounded-(--radius) px-3.5 py-[26px] text-[13.5px] leading-[1.45] text-on-bg-2 [border:1px_dashed_var(--on-bg-3)] ' +
    '[&_.ow-fly]:w-[84px] [&_.ow-fly]:flex-none [&_.ow-fly]:text-on-accent [&_.ow-fly]:[animation:ow-bob_2.8s_ease-in-out_infinite] motion-reduce:[&_.ow-fly]:[animation:none]',

  inboxEmpty: 'card ow-inbox-empty m-0 text-center [&_.meta]:m-0! [&_.meta]:text-center',
  post: `ow-post flex items-center gap-3 px-3.5 py-3 ${SHEET}`,
  from: 'ow-from min-w-0 flex-auto',
  when: 'ow-when text-[12px] text-ink-2',
  wax: `${WAX} size-9 text-[15px]`,
  seal: `${SEAL} bg-transparent px-3 py-[7px] text-[11px] text-accent-ink`,

  actions: 'ow-actions grid gap-2.5',
  send: `cta ow-send enabled:[border:var(--border)_solid_var(--accent)]! rounded-(--radius)! [box-shadow:var(--shadow)]! ${PHONE_SEND}`,
  secondary: 'ow-secondary-actions grid grid-cols-[minmax(0,1fr)] gap-2.5',
  chestButton:
    'cta ow-chest-button bg-transparent! text-on-bg-2! [border:var(--border)_solid_var(--on-bg-3)]! [box-shadow:none]! max-[1100px]:[border-width:1px]! max-[1100px]:py-[13px]!',

  back: `ow-back cursor-pointer rounded-(--radius-sm) bg-transparent px-3 py-[9px] ${CAPS} text-[11px] tracking-[.18em] text-on-bg-2 [border:1px_solid_var(--on-bg-3)] ${TAP} ${FOCUS_GROUND}`,
  quiet: 'ow-quiet m-0 px-2 pt-1 pb-0.5 text-center text-[12.5px] leading-[1.45] text-on-bg-3',
  error: 'ow-error text-[12px] text-on-accent',
  loadError: 'ow-error ow-load-error px-5 py-0 text-center text-[12px] text-on-accent',
  composeError: 'ow-error m-0 text-[12px] text-accent-ink',

  claim: 'card ow-claim p-[18px]! text-ink [background:var(--surface)]!',
  fieldset: 'ow-fieldset m-0 min-w-0 border-0 p-0',
  legend: 'label p-0',
  grid: 'ow-grid grid [grid-template-columns:repeat(4,1fr)] gap-[9px]',
  pick:
    'ow-pick flex cursor-pointer flex-col items-center gap-[7px] rounded-(--radius-sm) bg-transparent px-1 pt-[11px] pb-[9px] [border:1px_solid_var(--line-soft)] ' +
    'aria-pressed:px-[3px] aria-pressed:pt-2.5 aria-pressed:pb-2 aria-pressed:bg-surface-2 aria-pressed:[border:2px_solid_var(--accent)] ' + FOCUS,
  nameLabel: 'label ow-name-label mt-5! block',
  field: 'field mt-0! rounded-(--radius-sm)! bg-surface-2! px-3! py-[11px]! text-[15px]! [border:1px_solid_var(--line-soft)]!',
  hint: 'ow-hint m-0 mt-[9px] text-[12px] leading-[1.45] text-ink-2',
  claimError: 'ow-error text-[12px] text-accent-ink',
  claimButton: `cta ow-claim-button mt-[18px]! ${FOCUS}`,

  env: `ow-env mt-3.5 overflow-hidden px-4 pt-0 pb-[18px] ${SHEET}`,
  flap:
    'ow-flap relative -mx-4 my-0 h-[84px] bg-surface-2 [border-bottom:1px_solid_var(--line-soft)] [&_svg]:absolute [&_svg]:inset-0 [&_svg]:size-full ' +
    '[&_path]:fill-none [&_path]:stroke-line-soft [&_path]:[stroke-width:1.4] [&_path]:[vector-effect:non-scaling-stroke]',
  flapWax: `${WAX} absolute -bottom-[23px] left-1/2 z-2 size-[46px] text-[19px] [transform:translateX(-50%)_rotate(-4deg)]`,
  address: 'ow-address mt-9 text-center',
  to: 'ow-to font-display text-[25px] text-ink',
  byline: 'ow-byline m-0 mt-[5px] mb-3.5 text-[12px] text-ink-2',
  envError: 'ow-error m-0 mb-2.5 text-center text-[12px] text-accent-ink',
  breakSeal: `${BIG_SEAL} ow-break-seal`,
  openLetter: 'card ow-open-letter mt-3.5 grid gap-3.5 p-[18px]! text-ink [background:var(--surface)]!',
  reply: `${BIG_SEAL} ow-reply`,

  filters: 'ow-filters mx-0 my-3.5 flex flex-wrap gap-[7px] max-[1100px]:grid max-[1100px]:grid-cols-2',
  filter:
    `ow-filter cursor-pointer rounded-(--radius-sm) bg-transparent px-3 py-2 ${CAPS} text-[11px] tracking-[.14em] text-on-bg-2 [border:1px_solid_var(--on-bg-3)] ${TAP} ${FOCUS_GROUND} ` +
    'aria-pressed:bg-surface aria-pressed:[border-color:var(--line)] aria-pressed:text-accent-ink disabled:cursor-default disabled:opacity-55',
  chest: 'ow-chest grid [grid-template-columns:1fr] gap-3.5 [align-items:start] min-[900px]:[grid-template-columns:1fr_1fr]',
  chestCard: `ow-chest-card grid gap-[11px] px-4 py-[15px] ${SHEET}`,
  chestRoute: `ow-chest-route ${CAPS} text-[11px] tracking-[.18em] text-ink-2`,
  outboxStatus: 'ow-outbox-status font-hand text-[17px] leading-[1.4] text-ink-2',
};
