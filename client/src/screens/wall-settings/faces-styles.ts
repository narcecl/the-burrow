/** Utilidades de la página de Caras. Texto de 20 px o más, controles de 64 px o más. */
const INHERIT = '[font-family:inherit] [line-height:inherit]';
const BTN = `wsf-btn inline-flex min-w-[64px] cursor-pointer appearance-none items-center justify-center gap-[10px] whitespace-nowrap rounded-[16px] px-[14px] py-0 [border:2px_solid_var(--gold)] bg-surface-2 ${INHERIT} font-semibold text-ink disabled:border-dashed disabled:text-ink-2 disabled:cursor-default`;
const SUB = 'mx-1 my-0 text-[20px] leading-[1.3] text-on-bg-2';
const PROBLEM = 'wsf-names-problem text-[20px] font-semibold leading-[1.25] text-accent-ink';

export const WSF = {
  page: 'wsf mx-auto my-0 flex max-w-[520px] flex-col gap-[18px] px-4 pt-2 pb-10 text-on-bg',
  bar: 'wsf-bar flex min-h-[68px] items-center gap-3',
  back: 'wsf-back grid h-16 w-16 flex-none cursor-pointer place-items-center rounded-[16px] p-0 [border:2px_solid_var(--line)] bg-bg-2 [box-shadow:var(--shadow)] [&_svg]:h-[30px] [&_svg]:w-[30px] [&_svg]:fill-none [&_svg]:stroke-on-accent [&_svg]:[stroke-width:3.4] [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round]',
  title: 'wsf-title min-w-0 flex-1',
  h1: 'm-0 text-[32px] font-semibold leading-[1.05] text-on-bg',
  subtitle: 'mx-0 mt-[3px] mb-0 text-[20px] text-on-bg-2',
  status: `wsf-status ${SUB}`,
  foot: `wsf-foot ${SUB}`,
  card: 'wsf-card relative rounded-[12px] bg-surface px-4 py-3 text-ink [box-shadow:0_0_0_2px_var(--line),var(--shadow)]',
  label: 'wsf-label m-0 flex items-baseline justify-between gap-[10px] px-0 pt-1 pb-2 text-[20px] font-bold uppercase tracking-[0.2em] text-gold-ink [&_em]:font-normal [&_em]:not-italic [&_em]:normal-case [&_em]:tracking-[0.02em] [&_em]:text-ink-2',
  note: 'wsf-note m-0 text-[20px] leading-[1.3] text-ink-2',
  ring: 'wsf-ring inline-grid h-(--s) w-(--s) flex-none place-items-center rounded-full p-[calc(var(--s)*0.065)] [--s:60px] data-big:[--s:104px] [background:linear-gradient(180deg,var(--wall-foil),var(--line)_55%,var(--gold))] [box-shadow:0_0_0_1.5px_var(--kit-ring-dark)]',
  ringImage: 'h-full w-full rounded-full object-cover [grid-area:1/1]',
  ringLetter: 'grid h-full w-full place-items-center rounded-full bg-surface object-cover text-[29px] font-semibold leading-none text-ink [grid-area:1/1] [box-shadow:inset_0_0_0_2px_var(--line-soft)] [[data-big]>&]:text-[50px]',
  person: 'wsf-person px-0 pt-[6px] pb-[10px] border-solid border-surface-3 [border-width:0_0_1.5px] last:border-b-0',
  row: `wsf-row m-0 flex min-h-[80px] w-full cursor-pointer appearance-none items-center gap-3 p-0 [border:0] bg-transparent ${INHERIT} [font-size:inherit] [font-weight:inherit] text-left text-ink`,
  who: 'wsf-who min-w-0 flex-1',
  whoName: 'block text-[24px] font-semibold leading-[1.15]',
  whoKind: 'block text-[20px] text-ink-2',
  button: `${BTN} min-h-[64px] text-[21px]`,
  wide: `${BTN} wsf-wide mt-[10px] min-h-[72px] w-full text-[22px] [&_.wsf-ring]:[--s:48px] [&_.wsf-ring>b]:text-[23px]`,
  names: 'wsf-names grid items-center gap-x-[10px] gap-y-1 pl-[72px] [grid-template-columns:auto_minmax(0,1fr)_auto] max-[481px]:[grid-template-columns:minmax(0,1fr)_auto] max-[361px]:pl-0',
  namesLabel: 'text-[20px] font-bold uppercase tracking-[0.08em] text-gold-ink max-[481px]:col-span-full',
  namesInput: `min-h-[64px] w-full min-w-0 rounded-[12px] px-3 py-0 [border:2px_solid_var(--line-soft)] bg-surface-2 ${INHERIT} [font-weight:inherit] text-[22px] text-ink focus-visible:outline-3 focus-visible:outline-accent-ink focus-visible:outline-offset-1`,
  namesHelp: 'wsf-names-help col-span-full m-0 text-[20px] leading-[1.25] text-ink-2',
  namesProblem: `${PROBLEM} col-span-full m-0`,
  problem: `${PROBLEM} mx-0 mt-2 mb-0`,
  preview: 'wsf-preview flex items-center gap-[14px] [&>div]:min-w-0 [&>div]:flex-1 [&_span]:block [&_span]:text-[20px] [&_span]:text-ink-2 [&_time]:block [&_time]:text-[22px] [&_time]:text-gold-ink [&_b]:block [&_b]:text-[24px] [&_b]:font-semibold [&_b]:leading-[1.15]',
  library: 'wsf-library grid gap-[6px] [grid-template-columns:repeat(3,minmax(0,1fr))] [&_.wsf-ring]:[--s:78px]',
  choice: `m-0 flex min-h-[64px] cursor-pointer appearance-none flex-col items-center gap-1 rounded-[14px] px-[2px] pt-[6px] pb-1 [border:2px_solid_transparent] bg-transparent ${INHERIT} [font-size:inherit] [font-weight:inherit] text-ink aria-pressed:[border:3px_solid_var(--accent)] aria-pressed:bg-surface-2`,
  choiceName: 'max-w-full overflow-hidden text-ellipsis whitespace-nowrap text-[21px] font-semibold leading-[1.1]',
  chosen: 'wsf-chosen rounded-[6px] bg-accent px-2 py-0 text-[20px] font-bold text-surface',
};
