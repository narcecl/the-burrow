import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  MOBILE_PINNED_HREFS,
  MobileNavigation,
  mobileNavigationModel,
} from '../client/src/App.tsx';
import type { NavItem } from '../client/src/api.ts';
import { CHRISTMAS_THEMES, themeBlock, tokenThemes } from './fixtures/christmas-looks.ts';
import { CAL } from '../client/src/screens/Calendar.tsx';
import { KEEPER } from '../client/src/screens/CalendarKeeper.tsx';

const ROOT = join(import.meta.dir, '..');

function source(path: string): string {
  return readFileSync(join(ROOT, path), 'utf8');
}

/** The pixel heights a utility list declares (min-h-11 is 44px). */
function heights(classes: string): number[] {
  return [...classes.matchAll(/(?:^| )(?:min-h|h|size)-(?:(\d+)|\[(\d+)px\])(?= |$)/g)]
    .map((match) => (match[1] ? Number(match[1]) * 4 : Number(match[2])));
}

const SCREENS = ['client/src/screens/Calendar.tsx', 'client/src/screens/CalendarKeeper.tsx'];

/** A phone-sized nav so the six slots are the ones a child actually taps. */
const NAV: NavItem[] = [
  { href: '/', label: 'Home', glyph: '🏠', order: 0 },
  { href: '/grocery', label: 'Groceries', glyph: '🧺', order: 1 },
  { href: '/prayer', label: 'Prayer', glyph: '🙏', order: 2 },
  { href: '/owlery', label: 'The Owlery', glyph: '🦉', order: 3 },
  { href: '/training', label: 'Training Grounds', glyph: '⚔', order: 4 },
  { href: '/calendar', label: 'The Calendar', glyph: '🗓', order: 5 },
  { href: '/tasks', label: 'Tasks', glyph: '✅', order: 6 },
];

/** Everything a finger can land on in The Calendar. */
const TARGETS = {
  cell: CAL.cell, step: CAL.step, view: CAL.view, today: CAL.todayBtn, weekDay: CAL.wkDay,
  close: CAL.close, keeperAction: KEEPER.action, keeperLink: CAL.keeperLink,
};

/** Everything a reader reads inside or beside a control. */
const LABELS = {
  cellDate: CAL.cellDate, chip: CAL.chip, more: CAL.cellMore, weekday: CAL.weekday, weekHead: CAL.wkHead,
  weekChip: CAL.wkChip, weekTime: CAL.wkTime, view: CAL.view, today: CAL.todayBtn, legend: CAL.legendLabel,
  legendNote: CAL.legendNote, detailTime: CAL.detailTime, detailWhere: CAL.detailWhere, state: KEEPER.state,
  keeperAction: KEEPER.action, keeperLink: CAL.keeperLink,
};

describe('The Calendar on glass', () => {
  test('the phone bar has four pinned destinations and five rendered slots, none of them the Calendar', () => {
    const html = renderToStaticMarkup(
      createElement(MobileNavigation, {
        nav: NAV,
        path: '/calendar',
        open: false,
        onOpenChange: () => undefined,
        onNavigate: () => undefined,
      }),
    );

    expect(NAV.length).toBeGreaterThan(0);
    expect(html.length).toBeGreaterThan(0);
    expect(MOBILE_PINNED_HREFS).toEqual([
      '/',
      '/grocery',
      '/tasks',
      '/owlery',
    ]);
    expect(MOBILE_PINNED_HREFS).not.toContain('/calendar');
    // Five slots since 2026-09-26: four pinned plus More, the same for everyone.
    expect(html.match(/class="family-mobile-nav-item/g) ?? []).toHaveLength(5);
    expect(html).not.toContain('href="/calendar" class="family-mobile-nav-item');
    // The Calendar is reached from the sheet, where the server's nav puts it.
    expect(mobileNavigationModel(NAV).sheetOnly.map(({ href }) => href)).toContain('/calendar');
    expect(mobileNavigationModel(NAV).sheet.map(({ href }) => href)).toContain('/calendar');
  });

  test('every tappable element declares at least a 44px box', () => {
    for (const [name, classes] of Object.entries(TARGETS)) {
      const floors = heights(classes);
      expect(floors.length, `${name} declares a height floor`).toBeGreaterThan(0);
      for (const value of floors) expect(value, `${name} keeps a 44px floor`).toBeGreaterThanOrEqual(44);
    }
  });

  test('every label a control carries keeps an 11px source floor', () => {
    for (const [name, classes] of Object.entries(LABELS)) {
      const sizes = [...classes.matchAll(/text-\[(\d+)px\]/g)].map((match) => Number(match[1]));
      expect(sizes.length, `${name} declares a pixel font size`).toBeGreaterThan(0);
      for (const value of sizes) expect(value, `${name} stays at or above 11px`).toBeGreaterThanOrEqual(11);
    }
  });

  test('a chip’s words leave the screen but never the accessibility tree', () => {
    const classes = CAL.chipText.split(' ');
    expect(classes).not.toContain('hidden');
    expect(classes).not.toContain('invisible');
    // Clipped below the text breakpoint; printed above it.
    expect(classes).toContain('[clip-path:inset(50%)]');
    expect(classes).toContain('min-[700px]:[clip-path:none]');
  });

  test('seven columns clear 44px on a 320px phone by arithmetic, not by hope', () => {
    // 320 − 8px of rail − 2px of grid border = 310; 310 / 7 = 44.28.
    expect(CAL.stack).toContain('max-[431px]:px-1');
    expect(CAL.week).toContain('gap-0');
    expect(CAL.grid).toMatch(/(^| )border border-line-soft( |$)/);
  });

  test('the day detail is a sheet on glass and a column at the desk', () => {
    expect(CAL.detail).toContain('max-[1100px]:fixed!');
    expect(CAL.bodyOpen).toContain('min-[1100px]:grid-cols-');
    // 100dvh, never a percentage against a min-height ancestor.
    expect(CAL.detail).toContain('100dvh');
    // clip, never hidden — hidden makes a scroll container and kills sticky.
    expect(CAL.gridWrap).toContain('overflow-x-clip');
    expect(CAL.detail).toContain('env(safe-area-inset-bottom)');
    for (const path of SCREENS) {
      expect(source(path)).not.toContain('overflow-x-hidden');
      expect(source(path)).not.toContain('min-h-full');
    }
  });

  test('the screens carry no colour literal and no colour transition', () => {
    for (const path of SCREENS) {
      const content = source(path);
      expect(content, `${path} holds no colour literal`).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
      expect(content, `${path} never transitions`).not.toMatch(/\btransition(-colors|-all)?\b/);
      // --ink-3 is below the contrast floor on these surfaces.
      expect(content, `${path} never reaches for the lightest card ink`).not.toMatch(/text-ink-3|--ink-3\)/);
    }
  });

  test('the two feed inks exist in EVERY theme and in BOTH ink scales', () => {
    const tokens = source('design/tokens.css');
    // Christmas ISC-50: every theme in design/tokens.css, each block bounded by
    // its own closing brace, so a later block is never read as Halloween.
    expect(tokenThemes(tokens)).toEqual(expect.arrayContaining(['base', 'halloween', ...CHRISTMAS_THEMES]));
    const themes = tokenThemes(tokens).map((theme) => themeBlock(theme, tokens));
    const names = [
      '--cal-family',
      '--cal-work',
      '--cal-today',
      '--on-cal-family',
      '--on-cal-work',
      '--on-cal-today',
    ];

    expect(tokens.length).toBeGreaterThan(0);
    expect(themes.length).toBeGreaterThan(2);
    for (const block of themes) {
      expect(block.length).toBeGreaterThan(200);
      for (const name of names) {
        expect(block, `${name} is declared in this theme`).toContain(`${name}:`);
      }
    }
    // The screen only reaches them through tokens: a theme utility or var().
    const screen = source('client/src/screens/Calendar.tsx');
    for (const name of names) {
      expect(screen).toMatch(new RegExp(`var\\(${name}\\)|(text|bg|outline)-${name.slice(2)}\\b`));
    }
  });
});
