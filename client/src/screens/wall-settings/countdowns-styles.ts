/** Utilidades de la página de Cuentas regresivas. Texto de 20 px o más, controles de 64 px o más. */
const INHERIT = '[font-family:inherit] [line-height:inherit]';
const SUB = 'mx-1 my-0 text-[20px] leading-[1.3] text-on-bg-2';
const DISABLED = 'disabled:border-dashed disabled:text-ink-2 disabled:cursor-default';

export const WSC = {
  page: 'wsc mx-auto my-0 flex max-w-[520px] flex-col gap-4 px-4 pt-2 pb-10 text-on-bg',
  bar: 'wsc-bar flex min-h-[68px] items-center gap-3',
  back: 'wsc-back grid h-16 w-16 flex-none cursor-pointer place-items-center rounded-[16px] p-0 [border:2px_solid_var(--line)] bg-bg-2 [box-shadow:var(--shadow)] [&_svg]:h-[30px] [&_svg]:w-[30px] [&_svg]:fill-none [&_svg]:stroke-on-accent [&_svg]:[stroke-width:3.4] [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round]',
  title: 'wsc-title min-w-0 flex-1',
  h1: 'm-0 text-[32px] font-semibold leading-[1.05] text-on-bg',
  subtitle: 'mx-0 mt-[3px] mb-0 text-[20px] text-on-bg-2',
  status: `wsc-status ${SUB}`,
  foot: `wsc-foot ${SUB}`,
  said: `wsc-said ${SUB}`,
  card: 'wsc-card rounded-[12px] bg-surface px-4 py-2 text-ink [box-shadow:0_0_0_2px_var(--line),var(--shadow)]',
  label: 'wsc-label m-0 px-0 py-2 text-[20px] font-bold uppercase tracking-[0.2em] text-gold-ink',
  note: 'wsc-note m-0 px-0 py-[10px] text-[20px] leading-[1.3] text-ink-2',
  row: 'wsc-row flex min-h-[92px] items-center gap-3 px-0 py-[6px] border-solid border-surface-3 [border-width:0_0_1.5px] last:border-b-0',
  tile: 'wsc-tile w-[62px] flex-none overflow-clip rounded-[10px] bg-surface text-center [box-shadow:0_0_0_2px_var(--gold)]',
  month: 'block bg-accent text-[20px] font-bold not-italic leading-[1.3] tracking-[0.1em] text-surface',
  day: 'block text-[28px] font-semibold leading-[1.25]',
  text: 'wsc-tx min-w-0 flex-1',
  name: 'block text-[22px] font-semibold leading-[1.15] wrap-anywhere',
  left: 'wsc-left block text-[22px] font-bold leading-[1.2] text-accent-ink',
  meta: 'block text-[20px] leading-[1.2] text-ink-2',
  act: `wsc-act min-h-[72px] min-w-[88px] flex-none cursor-pointer appearance-none rounded-[16px] px-[10px] py-0 [border:2px_solid_var(--gold)] bg-surface-2 ${INHERIT} text-[20px] font-semibold text-ink ${DISABLED}`,
  go: `wsc-go min-h-[72px] cursor-pointer appearance-none rounded-[16px] px-[18px] py-0 [border:2px_solid_var(--line)] bg-accent ${INHERIT} text-[22px] font-bold text-on-accent ${DISABLED}`,
  pick: `wsc-pick group m-0 flex min-h-[76px] w-full cursor-pointer appearance-none items-center gap-3 rounded-none px-2 py-0 border-solid border-surface-3 [border-width:0_0_1.5px] last:border-b-0 bg-transparent ${INHERIT} [font-size:inherit] [font-weight:inherit] text-left text-ink aria-pressed:rounded-[12px] aria-pressed:bg-surface-2 aria-pressed:[box-shadow:inset_0_0_0_3px_var(--accent)] ${DISABLED}`,
  radio: "wsc-radio relative h-10 w-10 flex-none rounded-full [border:3px_solid_var(--gold)] bg-surface group-aria-pressed:border-line group-aria-pressed:bg-accent group-aria-pressed:before:absolute group-aria-pressed:before:left-[10px] group-aria-pressed:before:top-[10px] group-aria-pressed:before:h-2 group-aria-pressed:before:w-[14px] group-aria-pressed:before:border-solid group-aria-pressed:before:border-surface group-aria-pressed:before:[border-width:0_0_3px_3px] group-aria-pressed:before:[transform:rotate(-45deg)] group-aria-pressed:before:[content:'']",
  or: 'wsc-or m-0 text-center text-[20px] font-bold uppercase tracking-[0.2em] text-on-bg-2',
  fieldLabel: 'wsc-field-label mx-[2px] mt-2 mb-1 block text-[20px] text-ink-2',
  field: `wsc-field mb-2 min-h-[64px] w-full rounded-[12px] px-3 py-0 [border:2px_solid_var(--line-soft)] bg-surface-2 ${INHERIT} [font-weight:inherit] text-[22px] text-ink focus-visible:outline-3 focus-visible:outline-accent-ink focus-visible:outline-offset-1`,
  problem: 'wsc-problem mx-1 my-0 text-[20px] font-semibold leading-[1.25] text-on-bg',
};
