import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  MOBILE_PINNED_HREFS,
} from '../client/src/App.tsx';
import type {
  GroceryState,
  Person,
} from '../client/src/api.ts';
import {
  GroceryUnavailable,
  GroceryView,
} from '../client/src/screens/Grocery.tsx';

const ROOT = join(import.meta.dir, '..');

function source(path: string): string {
  return readFileSync(join(ROOT, path), 'utf8');
}

const MEMBER: Person = {
  id: 'usr_sam',
  name: 'Sam',
  username: 'sam',
  glyph: 'A',
  role: 'member',
  auth_kind: 'pin',
};

const STATE: GroceryState = {
  viewer: { user_id: MEMBER.id },
  items: [
    {
      id: 'item_own',
      name: 'Oat milk',
      qty_note: 'two cartons',
      added_by_name: 'Sam',
      requesters: ['Nora'],
      created_at: '2026-08-23T12:00:00.000Z',
    },
    {
      id: 'item_other',
      name: 'Apples',
      qty_note: null,
      added_by_name: 'Alex',
      requesters: [],
      created_at: '2026-08-23T13:00:00.000Z',
    },
  ],
  history_names: ['bananas', 'oat milk'],
};

const NOOP = () => undefined;

function groceryHtml(state: GroceryState, pending: string | null = null): string {
  return renderToStaticMarkup(
    createElement(GroceryView, {
      state,
      pending,
      notice: null,
      onAddItem: NOOP,
      onDoneItem: NOOP,
    }),
  );
}

function checkboxFor(html: string, itemId: string): string {
  const escaped = itemId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return html.match(new RegExp(`<input[^>]*data-grocery-done="${escaped}"[^>]*>`))?.[0] ?? '';
}

describe('Phase 7 Grocery family surface', () => {
  test('a signed-in member sees the shared list and may check off every item', () => {
    const html = groceryHtml(STATE);

    expect(html.length).toBeGreaterThan(0);
    expect(html).toContain('LA ENTRADA');
    expect(html).not.toContain('THE STORES');
    expect(html).toContain('Oat milk');
    expect(html).toContain('two cartons');
    expect(html).toContain('Sam + Nora');
    expect(html).toContain('Apples');
    expect(html).toContain('data-grocery-done="item_own"');
    expect(html).toContain('data-grocery-done="item_other"');
    expect(html).toContain('aria-label="Marcar Oat milk"');
    expect(html).toContain('aria-label="Marcar Apples"');
    expect(html.match(/<li /g) ?? []).toHaveLength(2);
    expect(html.indexOf('Oat milk')).toBeLessThan(html.indexOf('Apples'));
    expect(html).not.toContain('data-grocery-remove=');
    expect(html).not.toContain('data-grocery-route=');
    expect(html).not.toContain('data-grocery-quick-route=');
    expect(html).not.toContain('data-grocery-sweep=');
    expect(html).not.toContain('data-grocery-promote=');
    expect(html).not.toContain('data-grocery-demote=');

    const checking = groceryHtml(STATE, 'done:item_own');
    const ownCheckbox = checkboxFor(checking, 'item_own');
    const otherCheckbox = checkboxFor(checking, 'item_other');
    expect(ownCheckbox.length).toBeGreaterThan(0);
    expect(otherCheckbox.length).toBeGreaterThan(0);
    expect(ownCheckbox).toContain('checked=""');
    expect(ownCheckbox).toContain('disabled=""');
    expect(otherCheckbox).not.toContain('checked=""');
    expect(otherCheckbox).toContain('disabled=""');
  });

  test('the flat list has one honest empty state', () => {
    const html = groceryHtml({
      ...STATE,
      items: [],
      history_names: [],
    });

    expect(html.length).toBeGreaterThan(0);
    expect(html).toContain('No hay nada esperando en la lista.');
    expect(html).not.toContain('<ul');
    expect(html).not.toContain('THE STORES');
  });

  test('loading and failed reads render honest, actionable states', () => {
    const loading = renderToStaticMarkup(
      createElement(GroceryUnavailable, {
        loaded: false,
        notice: null,
        onRetry: NOOP,
      }),
    );
    const failed = renderToStaticMarkup(
      createElement(GroceryUnavailable, {
        loaded: true,
        notice: 'The list is out of reach.',
        onRetry: NOOP,
      }),
    );

    expect(loading).toContain('role="status"');
    expect(loading).toContain('Reuniendo la lista…');
    expect(failed).toContain('role="alert"');
    expect(failed).toContain('The list is out of reach.');
    expect(failed).toContain('>Inténtalo de nuevo</button>');
  });

  test('a successful family mutation hides stale controls and remains accepted when refresh fails', () => {
    const familySource = source('client/src/screens/Grocery.tsx');
    const refreshFailed = renderToStaticMarkup(createElement(GroceryUnavailable, {
      loaded: true,
      notice: 'El cambio se realizó, pero la lista de compras no se pudo actualizar. Inténtalo de nuevo.',
      onRetry: NOOP,
    }));

    // Smooth pass (ISC-102, CONTRACT.md §12.5): the list stays on screen while it refreshes; the stale controls
    // stay unusable because every checkbox is disabled until the refresh's finally clears `pending`.
    expect(familySource).toMatch(
      /await action\(\);[\s\S]*?await api\.groceryState\(\)/,
    );
    expect(familySource).toContain(
      'El cambio se guardó, pero no se pudo actualizar la lista de compras.',
    );
    expect(familySource).toMatch(
      /await action\(\);[\s\S]*?catch \(error\)[\s\S]*?return false;[\s\S]*?await api\.groceryState\(\)/,
    );
    expect(familySource).toContain('busy={pending !== null}');
    expect(familySource).toMatch(
      /const next = await api\.groceryState\(\);[\s\S]*?\} finally \{\s*setPending\(null\);/,
    );
    expect(familySource).toMatch(
      /El cambio se guardó, pero no se pudo actualizar la lista de compras\.[\s\S]*?return true;/,
    );
    expect(familySource).toMatch(
      /const accepted = await onAdd[\s\S]*?if \(accepted === false\) return;[\s\S]*?setName\(''\)/,
    );
    expect(refreshFailed).toContain('role="alert"');
    expect(refreshFailed).toContain('>Inténtalo de nuevo</button>');
  });

  test("groceries reach home only as a Keeper's line, and only while something is on the list", async () => {
    // 2026-09-26 redesign: Groceries left the family's home; a parent sees them
    // in "Para los Guardianes" when there is something to order.
    const { planDay } = await import('../client/src/home-plan.ts');
    const { HomeKeepers } = await import('../client/src/screens/Home.tsx');
    const keepers = (role: 'admin' | 'member', needs: number | null) =>
      planDay({ role, userId: 'usr', widgets: needs === null ? {} : { grocery: { needs } }, now: new Date() }).keepers;

    const three = keepers('admin', 3);
    expect(three.map(({ key }) => key)).toEqual(['keeper-grocery']);
    expect(three[0]!.meta).toBe('3 cosas en la lista, listas para pedir');
    expect(keepers('admin', 1)[0]!.meta).toBe('1 cosa en la lista, listas para pedir');
    const present = renderToStaticMarkup(createElement(HomeKeepers, { items: three, go: NOOP }));
    expect(present).toContain('data-href="/grocery"');
    expect(present).toContain('Para los Guardianes');
    expect(present).not.toContain('🧺');

    expect(keepers('admin', 0)).toEqual([]);
    expect(keepers('admin', null)).toEqual([]);
    expect(keepers('member', 3)).toEqual([]);
    expect(renderToStaticMarkup(createElement(HomeKeepers, { items: [], go: NOOP }))).toBe('');
  });

  test('API, route and stylesheet are wired by name, and home hands groceries to the Keepers alone', () => {
    const apiSource = source('client/src/api.ts');
    const appSource = source('client/src/App.tsx');
    const homeSource = source('client/src/screens/Home.tsx');

    expect(apiSource.length).toBeGreaterThan(0);
    expect(appSource.length).toBeGreaterThan(0);
    expect(homeSource.length).toBeGreaterThan(0);
    expect(apiSource).toContain('grocery?: GroceryWidget');
    expect(apiSource).toContain("'/api/m/grocery/state'");
    expect(apiSource).toContain('checkOffGroceryItem:');
    expect(apiSource).toContain('/api/m/grocery/items/${encodeURIComponent(id)}/done');
    expect(appSource).toContain("path === '/grocery'");
    expect(homeSource).toContain('<HomeKeepers items={plan.keepers} go={go} />');
    expect(source('client/src/home-plan.ts')).toContain('if (grocery && grocery.needs > 0) {');
  });

  test('the phone bar is the approved five slots, with Groceries on it', () => {
    expect(MOBILE_PINNED_HREFS).toEqual([
      '/',
      '/grocery',
      '/tasks',
      '/owlery',
    ]);
    expect(MOBILE_PINNED_HREFS).toContain('/grocery');
  });

  test('all interactive targets clear their touch floors', () => {
    const html = groceryHtml(STATE);
    const tags = html.match(/<(input|button)[^>]*>/g) ?? [];
    expect(tags).toHaveLength(5);
    for (const tag of tags) {
      expect(tag).toMatch(tag.includes('type="checkbox"') ? /class="[^"]*\bsize-11 min-w-11\b/ : /class="[^"]*\bmin-h-11\b/);
    }
  });

  test('the page, its stack and its cards can shrink to a narrow phone', () => {
    const html = groceryHtml(STATE);
    expect(html).toMatch(/<main class="[^"]*\bw-full min-w-0\b/);
    expect(html).toContain('card min-w-0 wrap-anywhere');
    expect(html).toContain('max-[601px]:grid-cols-[minmax(0,1fr)]');
    // The Keepers' groceries line is a home row (home.css) since 2026-09-26.
    const home = source('client/src/home.css');
    expect(home).toMatch(/\.home-row\s*\{[^}]*touch-action:\s*manipulation/s);
    expect(home).toMatch(/\.home-txt\s*\{[^}]*min-width:\s*0/s);
    expect(home).toMatch(/\.home-t\s*\{[^}]*overflow-wrap:\s*anywhere/s);
  });

  test('the Grocery screen uses no colour literals or background transitions', () => {
    const screen = source('client/src/screens/Grocery.tsx');
    expect(screen).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
    expect(screen).not.toMatch(/\btransition(-colors|-all)?\b/);
    expect(screen).not.toContain('text-ink-3');
  });
});
