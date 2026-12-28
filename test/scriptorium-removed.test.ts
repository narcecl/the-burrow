import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../server/app.ts';
import { openDb } from '../server/db.ts';
import { collectExport } from '../server/export.ts';
import { allMigrations, navigation } from '../server/modules/index.ts';
import { BAR_LABELS, MOBILE_PINNED_HREFS } from '../client/src/nav.ts';

const tmp = mkdtempSync(join(tmpdir(), 'burrow-scriptorium-removed-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

describe('scriptorium is gone from the house', () => {
  test('a database with a leftover scriptorium table still starts and exports', () => {
    const dbPath = join(tmp, 'old.sqlite');
    const old = openDb(dbPath, allMigrations());
    old.exec('CREATE TABLE scriptorium_decks (id TEXT PRIMARY KEY)');
    old.close();
    const app = createApp(dbPath);
    try {
      const files = collectExport(app.db);
      expect(Array.isArray(files)).toBe(true);
      expect(files.some((file) => file.path.startsWith('scriptorium/'))).toBe(false);
    } finally {
      app.db.close();
    }
  });

  test('the phone bar is Today, Groceries, Tasks, Letters; navigation has no Remembrall', () => {
    expect(MOBILE_PINNED_HREFS).toEqual(['/', '/grocery', '/tasks', '/owlery']);
    expect(BAR_LABELS['/grocery']).toBe('Groceries');
    expect(navigation().some((entry) => entry.href === '/remembrall')).toBe(false);
  });
});
