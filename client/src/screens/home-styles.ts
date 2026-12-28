/**
 * Utilidades compartidas de Inicio: la tarjeta de papel, el botón principal y
 * las filas de "La casa". ZoneMode y PensieveHome también las usan.
 *
 * El papel pinta crema (--ink*); el saludo y los rótulos van sobre el fondo (--on-*).
 * Las clases home-* que quedan son ganchos para zone.css, pensieve.css y estas variantes.
 */

export const HOME_SHEET = 'home-sheet rounded-(--radius) border border-line bg-surface text-ink shadow-card';

export const HOME_CTA =
  'home-cta relative mt-6 flex min-h-[52px] w-full cursor-pointer touch-manipulation items-center justify-center gap-2.5 ' +
  'rounded-(--radius-sm) border-0 bg-accent px-4 py-2 font-display text-[13px] tracking-[.22em] text-surface uppercase ' +
  '[&_svg.i]:size-[18px]! focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-gold-ink ' +
  '[.home-young_&]:min-h-[60px] [.home-young_&]:text-[15px] ' +
  'max-[1100px]:[.home:not(.home-young)_&]:min-h-11 max-[1100px]:[.home:not(.home-young)_&]:leading-[1.3] ' +
  'max-[1100px]:[.home:not(.home-young)_&]:tracking-[.12em]';

export const HOME_HROW =
  'home-hrow flex min-h-11 w-full cursor-pointer touch-manipulation items-start gap-4 border-0 bg-transparent px-4 py-3 ' +
  'text-left font-body text-[15px] text-ink [&+.home-hrow]:[border-top:1px_solid_var(--line-soft)] ' +
  'focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-accent';

export const HOME_HK =
  'home-hk w-16 flex-none pt-1 text-[11px] tracking-[.2em] text-ink-2 uppercase max-[361px]:w-[52px]';

export const HOME_HV = 'home-hv grid min-w-0 flex-1 gap-1 text-[15px] text-ink wrap-anywhere';
