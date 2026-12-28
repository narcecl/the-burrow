import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../server/app.ts';
import { navigation } from '../server/modules/index.ts';
import { standaloneTimers } from '../server/modules/house/timer-start.ts';
import { seed } from '../server/seed.ts';

let tmp: string;
let saved: [string, string | undefined][];

const KEYS = [
  'BURROW_DEMO_MODE',
  'BURROW_WALL_NETS',
  'BURROW_WALL_SATELLITE',
  'BURROW_HA_URL',
  'BURROW_HA_TOKEN',
  'BURROW_HASS_URL',
  'BURROW_HASS_TOKEN',
] as const;

beforeEach(() => {
  tmp = mkdtempSync(join(tmpdir(), 'burrow-house-timers-'));
  saved = KEYS.map((k) => [k, process.env[k]]);
  for (const k of KEYS) delete process.env[k];
  process.env.BURROW_DEMO_MODE = 'on';
  process.env.BURROW_WALL_NETS = '192.168.1.0/24';
  standaloneTimers.clear();
});

afterEach(() => {
  for (const [k, v] of saved) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  standaloneTimers.clear();
  rmSync(tmp, { recursive: true, force: true });
});

describe('house module: timers', () => {
  test('demo mode: timer-start returns 200 { ok: true } and audits house.panel.timer.start', async () => {
    const app = createApp(join(tmp, 'house.sqlite'));
    seed(app.db);
    try {
      const res = await app.fetch(
        new Request('http://burrow.local/api/panel/m/house/timer-start', {
          method: 'POST',
          headers: { host: 'burrow.local', 'content-type': 'application/json' },
          body: JSON.stringify({ id: 'house_timer_start_01', seconds: 300, name: 'dinner' }),
        }),
        '192.168.1.50',
      );
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ ok: true });
      expect(standaloneTimers.size).toBe(1);

      const audits = app.db
        .query<{ action: string }, []>("SELECT action FROM audit_log WHERE action LIKE 'house.panel.timer.%' ORDER BY rowid")
        .all();
      expect(audits.map((row) => row.action)).toEqual(['house.panel.timer.start']);
    } finally {
      app.db.close();
    }
  });

  test('an address outside BURROW_WALL_NETS is refused', async () => {
    const app = createApp(join(tmp, 'house-nets.sqlite'));
    seed(app.db);
    try {
      const res = await app.fetch(
        new Request('http://burrow.local/api/panel/m/house/timer-start', {
          method: 'POST',
          headers: { host: 'burrow.local', 'content-type': 'application/json' },
          body: JSON.stringify({ id: 'house_timer_outside_01', seconds: 300, name: 'dinner' }),
        }),
        '10.0.0.5',
      );
      expect(res.status).toBe(404);
      expect(standaloneTimers.size).toBe(0);
    } finally {
      app.db.close();
    }
  });

  test('navigation() does not include house', () => {
    expect(navigation().some((entry) => entry.href === '/house' || entry.label.toLowerCase() === 'house')).toBe(false);
  });
});
