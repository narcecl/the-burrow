/**
 * Utilidades del Modo Zona en Inicio: la tarjeta de un progenitor (ZM, crema,
 * --ink*) y la pantalla de una niña (ZG, sobre el fondo, --on-*).
 * El marcador de la cocina, los botones (.zbtn), los sellos y las animaciones
 * siguen en zone.css. Las clases zm-* y zg-* quedan como ganchos.
 */

const HALO = "before:pointer-events-none before:absolute";
const LIST = 'p-0 [list-style:none]';
const FACE = 'flex min-w-0 flex-col items-center gap-[3px] text-center';
const RAIL = 'absolute inset-x-0 h-3.5 overflow-hidden rounded-(--radius-pill)';
const FILL = 'absolute [inset:0_auto_0_0] [background-image:repeating-linear-gradient(45deg,var(--wax-lo)_0_3px,transparent_3px_8px)]';
const FLAG = 'absolute flex flex-col items-center [transform:translateX(-50%)] [&_i]:block [&_i]:w-0.5 [&_span]:text-[12px] [&_span]:whitespace-nowrap';
const MARKER = 'absolute grid size-[30px] place-items-center rounded-[50%] bg-surface text-ink [transform:translateX(-50%)] [&_svg.i]:size-[18px]!';
const PASSED = "before:content-['✓_']";

export const ZM = {
  card:
    'zm relative mt-6 px-4 pt-6 pb-4 text-ink @container ' +
    'before:pointer-events-none before:absolute before:inset-[5px] before:rounded-(--radius-sm) before:[border:1px_solid_var(--line-soft)]',
  live: 'is-live [border:4px_double_var(--gold)]! pt-4! before:hidden',
  head: 'zm-head flex items-center gap-3',
  broom: 'zm-broom grid size-12 flex-none place-items-center rounded-[50%] bg-surface-2 text-gold-ink [border:1.5px_solid_var(--line-soft)] [&_svg.i]:size-[26px]!',
  title: 'zm-title m-0 font-display text-[26px] leading-[1.1] font-medium text-ink',
  sub: 'zm-sub m-0 mt-1 text-[15px] leading-[1.35] text-ink-2',
  subAfterLock: 'zm-sub m-0 mt-2 text-[15px] leading-[1.35] text-ink-2',
  start: 'zm-start mt-4! disabled:cursor-progress',
  liveTitle: 'zm-live m-0 flex items-center gap-2 font-body text-[12px] leading-[1.3] font-bold tracking-(--track) text-accent-ink uppercase',
  dot:
    'zm-dot relative size-3 flex-none rounded-[50%] bg-accent ' +
    "after:absolute after:-inset-[5px] after:rounded-[50%] after:content-[''] after:[border:2px_solid_var(--accent)] " +
    'after:[animation:zm-ring_2.4s_ease-out_infinite] motion-reduce:after:[animation:none]',
  clockrow: 'zm-clockrow mt-2 flex flex-wrap items-end gap-x-4 gap-y-1',
  clock: 'zm-clock m-0 font-display text-[68px] leading-[.95] font-medium tracking-[-.01em] text-ink tabular-nums',
  clockmeta: 'zm-clockmeta grid gap-0.5 pb-2 text-[15px] leading-[1.3] text-ink-2 [&_b]:font-semibold [&_b]:text-ink',

  track: 'relative mx-1 mt-4 h-14',
  rail: `${RAIL} top-3.5 bg-surface-2 [border:1.5px_solid_var(--gold-ink)]`,
  fill: `${FILL} bg-gold`,
  flag: `${FLAG} top-0 [&_i]:h-[30px] [&_i]:bg-gold-ink [&_span]:mt-1 [&_span]:text-ink-2 [&_span]:tabular-nums`,
  passed: PASSED,
  marker: `${MARKER} top-1.5 [border:2px_solid_var(--ink)]`,

  faces: `zm-faces m-0 mt-4 grid grid-cols-3 gap-x-2 gap-y-3 pt-3 [border-top:1px_solid_var(--line-soft)] @min-[430px]:grid-cols-6 ${LIST}`,
  face: `zm-face ${FACE}`,
  av: 'zm-av relative grid size-[46px] place-items-center rounded-[50%] bg-surface-2 text-[24px] leading-none',
  avOpen: '[border:1.5px_dashed_var(--gold-ink)]',
  avDone: '[border:2.5px_solid_var(--gold-ink)] [&_.seal]:absolute [&_.seal]:-right-1.5 [&_.seal]:-bottom-1.5 [&_.seal]:size-[22px]!',
  faceName: 'zm-face-name text-[14px] text-ink wrap-anywhere',
  faceState: 'zm-face-state text-[12px] tracking-[.06em] whitespace-nowrap text-ink-2',
  faceStateDone: 'zm-face-state text-[12px] tracking-[.06em] whitespace-nowrap font-bold text-ink',

  house:
    `zm-house m-0 mt-4 flex flex-wrap gap-1.5 ${LIST} ` +
    '[&_li]:inline-flex [&_li]:min-h-[30px] [&_li]:items-center [&_li]:gap-1.5 [&_li]:rounded-(--radius-pill) [&_li]:px-2.5 [&_li]:py-[3px] [&_li]:text-[13px] ' +
    '[&_li]:[border:1px_solid_var(--line-soft)] [&_li]:bg-surface-2 [&_li]:text-ink-2 [&_li_b]:font-bold [&_li_b]:text-ink ' +
    '[&_li.failed]:[border:2px_solid_var(--accent-ink)] [&_li.failed]:bg-surface [&_li.failed]:text-accent-ink [&_li.failed_b]:text-accent-ink ' +
    '[&_li.off]:[border-style:dashed]',

  controls: 'zm-controls mt-4 grid grid-cols-3 gap-2 @max-[271px]:[&_.zbtn_svg.i]:hidden',
  confirm: 'zm-confirm mt-4 rounded-(--radius-sm) bg-surface p-3 [border:2px_solid_var(--accent-ink)]',
  lockConfirm: 'zm-confirm mt-3 rounded-(--radius-sm) bg-surface p-3 [border:2px_solid_var(--accent-ink)]',
  question: 'm-0 mb-3 text-[16px] leading-[1.35] text-ink [&_small]:mt-1 [&_small]:block [&_small]:text-[14px] [&_small]:text-ink-2',
  row2: 'row2 grid grid-cols-2 gap-2',
  toast: "zm-toast m-0 mt-3 text-[15px] text-ink before:font-bold before:content-['✓_'] empty:hidden",
  problem: "zm-problem m-0 mt-3 text-[15px] font-bold text-accent-ink before:content-['✗_']",

  last: 'zm-last mt-4 pt-3 [border-top:1px_solid_var(--line-soft)]',
  lastHead: 'zm-last-head m-0 mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1',
  lastKicker: 'k text-[11px] tracking-(--track) text-ink-2 uppercase',
  lastOutcome: 'o text-[15px] text-ink',
  roll: `zm-roll m-0 grid grid-cols-2 gap-x-3 gap-y-2 @min-[430px]:grid-cols-3 ${LIST} [&_.seal]:size-[22px]!`,
  rollRow: 'flex min-h-10 min-w-0 items-center gap-2 text-ink',
  rollGlyph: 'g w-[26px] flex-none text-center text-[22px]',
  rollNameTime: 'nt grid min-w-0 flex-1',
  rollName: 'n text-[15px] leading-[1.2] wrap-anywhere',
  rollTime: 't text-[13px] leading-[1.25] text-ink-2 tabular-nums',
  rollTimeNot: 't text-[13px] leading-[1.25] font-bold text-ink tabular-nums',
  rollRing: 'ring size-5! flex-none rounded-[50%] [border:1.5px_dashed_var(--gold-ink)]',

  lock: 'zm-lock mt-4 rounded-(--radius-sm) bg-surface p-3 text-ink [border:3px_double_var(--accent-ink)]',
  lockLine: 'zm-lock-line m-0 font-display text-[18px] leading-[1.3] font-bold text-ink wrap-anywhere',
  lockOpen: `zm-lock-open m-0 mt-3 grid gap-2 ${LIST}`,
  lockRow: 'flex min-h-10 min-w-0 items-center gap-2 text-[15px] leading-[1.3] text-ink',
  lockGlyph: 'g w-[26px] flex-none text-center text-[22px]',
  lockText: 't min-w-0 flex-1 text-ink wrap-anywhere [&_b]:font-bold',
  unlock: 'zm-unlock mt-3 w-full',
};

export const ZG = {
  root: 'zg @container',
  banner:
    'zg-banner relative mt-6 pt-4 pb-2 text-center text-on-bg [border-top:1px_solid_var(--line)] [border-bottom:1px_solid_var(--line)] min-[1100px]:[.home-left>.zg:first-child>&]:mt-0 ' +
    `${HALO} before:top-[30px] before:left-1/2 before:h-[170px] before:w-[min(340px,100%)] before:rounded-[50%] before:[transform:translateX(-50%)] ` +
    'before:[background:radial-gradient(ellipse_at_center,var(--candle-halo)_0%,transparent_70%)] ' +
    'before:[animation:zone-breathe_6s_ease-in-out_infinite] motion-reduce:before:[animation:none]',
  live: 'zg-live relative m-0 flex items-center justify-center gap-2 font-display text-[18px] tracking-[.22em] text-on-accent uppercase [&_svg.i]:size-6! [&_svg.flip]:[transform:scaleX(-1)]',
  clock: 'zg-clock relative m-0 mt-1 font-display text-[92px] leading-none font-medium tracking-[-.01em] text-on-bg tabular-nums',
  clockLast: '[animation:zone-beat_1s_ease-in-out_infinite] motion-reduce:[animation:none]',
  clockLabel: 'zg-clock-l relative m-0 mt-0.5 text-[14px] tracking-[.16em] text-on-bg-2 uppercase [&_b]:font-normal [&_b]:text-on-bg',

  track: 'relative mx-3.5 mt-4 h-[52px]',
  rail: `${RAIL} top-3 bg-bg-2 [border:1.5px_solid_var(--on-bg-2)]`,
  fill: `${FILL} bg-on-accent`,
  flag: `${FLAG} top-0.5 [&_i]:h-8 [&_i]:bg-on-bg [&_span]:mt-0.5 [&_span]:text-on-bg-2 [&.passed_span]:text-on-bg`,
  passed: PASSED,
  marker: `${MARKER} top-1 [border:2px_solid_var(--on-accent)]`,

  next: 'zg-next relative m-0 mt-1 text-[14px] text-on-bg-2 [&_b]:font-normal [&_b]:text-on-bg',
  called: 'zg-next zg-called relative m-0 mt-1 text-[14px] text-on-bg-2 [&_b]:font-bold [&_b]:tracking-[.08em] [&_b]:text-on-accent [&_b]:uppercase',

  card:
    'card zg-card mt-4! text-ink! [&_.tasks-row]:min-h-14! [&_.tasks-name]:text-[20px]! [&_.tasks-name]:text-ink! [&_.tasks-meta]:text-[14px]!',
  head: 'zg-head flex flex-wrap items-baseline justify-between gap-2',
  title: 'm-0 font-display text-[24px] font-medium text-ink',
  count: 'c text-[15px] text-ink-2 [&_b]:font-display [&_b]:text-[22px] [&_b]:font-normal [&_b]:text-ink',
  boxes: 'zg-boxes mt-2 mb-1 flex flex-wrap gap-1.5',
  box: 'grid size-5 place-items-center rounded-(--radius-sm) text-[15px] leading-none text-surface not-italic',
  boxOpen: 'bg-surface [border:2px_solid_var(--gold-ink)]',
  boxDone: 'done bg-accent [border:2px_solid_var(--accent)]',
  tip: 'zg-tip m-0 mt-2 text-[14px] text-ink-2',

  win: 'zg-win overflow-clip text-center',
  sparks: 'sparks pointer-events-none absolute inset-0 overflow-hidden',
  winKicker: 'k m-0 mt-2 text-[13px] font-bold tracking-(--track) text-accent-ink uppercase',
  winTitle: 'm-0 mt-3 font-display text-[30px] leading-[1.15] font-medium text-ink',
  winText: 'm-0 mt-2 text-[16px] text-ink-2',
  mine: 'zg-mine mt-3 text-start',
  summary: 'flex min-h-11 cursor-pointer items-center justify-center text-[13px] tracking-(--track) text-ink-2 uppercase',

  section: 'zg-sec mt-6 mb-3 flex items-center gap-3 after:h-px after:flex-1 after:bg-line after:opacity-45 after:content-[\'\']',
  sectionTitle: 'm-0 text-[11px] font-normal tracking-(--track) whitespace-nowrap text-on-bg-2 uppercase',
  sectionCount: 'n order-2 text-[12px] whitespace-nowrap text-on-bg-2',
  faces: `zg-faces m-0 grid grid-cols-6 gap-1 @max-[331px]:grid-cols-3 @max-[331px]:gap-y-3 ${LIST}`,
  face: `zg-face ${FACE}`,
  av: 'zg-av relative grid size-11 place-items-center rounded-[50%] bg-bg-2 text-[22px] leading-none text-on-bg',
  avOpen: '[border:1.5px_dashed_var(--on-bg-2)]',
  avDone: '[border:2.5px_solid_var(--on-accent)] [&_.seal]:absolute [&_.seal]:-right-1.5 [&_.seal]:-bottom-1.5 [&_.seal]:size-5!',
  avMe: 'outline-2 outline-offset-2 outline-on-bg outline-solid',
  faceName: 'zg-fn text-[13px] text-on-bg wrap-anywhere',
  faceState: 'zg-fs text-[12px] whitespace-nowrap text-on-bg-2',
  faceStateDone: 'zg-fs text-[12px] whitespace-nowrap font-bold text-on-bg',
  toast: 'zg-toast m-0 mt-3 text-center text-[15px] text-on-bg empty:hidden',
};
