import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createUser, setGrants } from '../../server/auth.ts';
import { MEDIA_DIR } from '../../server/media.ts';
import type { DB } from '../../server/db.ts';
import { feedOwl, preenOwl } from '../../server/modules/owlery/care.ts';
import { claimOwl, sendLetter } from '../../server/modules/owlery/index.ts';
import { seedUsers, userId } from '../../server/seed.ts';

/**
 * A house with something in every remaining module that exports: the seeded
 * family, one guest, and at least one row in every durable table.
 */
export function populateEveryModule(db: DB, exportDir: string): void {
  seedUsers(db);
  populatePeople(db);
  populateMedia(db, exportDir);
  populateOwlery(db);
  populateGrocery(db);
  populateMusic(db);
  populatePensieve(db);
  populateTasks(db);
  populateCalendarWall(db);
}

const AT = '2026-09-01T10:00:00.000Z';

const alex = () => userId('Alex');
const sam = () => userId('Sam');
const nora = () => userId('Nora');
const leo = () => userId('Leo');

function populateCalendarWall(db: DB): void {
  db.query("INSERT INTO calendar_wall_events (google_id, added_by, via, state) VALUES (?, ?, 'wall', 'saved')")
    .run(`b0${'7'.repeat(32)}`, nora());
}

function populatePensieve(db: DB): void {
  db.query('INSERT INTO pensieve_people (person_id, user_id, immich_name) VALUES (?, ?, ?)')
    .run('0e4d5f8a-1b2c-4d3e-8f90-a1b2c3d4e5f6', nora(), 'Zz Fixture | Nora');
}

function populateMusic(db: DB): void {
  const item = { id: 'spotify:album:1234567890123456789012', type: 'album', title: 'Zz Fixture Music Album', subtitle: 'Zz Fixture Artist', art: null };
  db.query('INSERT INTO music_hearts VALUES(?,?,?,?)').run(nora(), item.id, JSON.stringify(item), '2026-10-11T00:00:00.000Z');
  db.query('INSERT INTO music_home_speakers VALUES(?,?)').run(nora(), 'media_player.starter_kitchen');
}

function populateMedia(db: DB, _exportDir: string): void {
  const bytes = new Uint8Array([0x4f, 0x67, 0x67, 0x53, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const id = new Bun.CryptoHasher('sha256').update(bytes).digest('hex');
  db.query(
    `INSERT INTO media (id, kind, mime, ext, bytes, original, uploaded_by, created_at)
     VALUES (?, 'audio', 'audio/ogg', 'ogg', ?, 'fixture.ogg', ?, ?)`,
  ).run(id, bytes.byteLength, userId('Alex'), AT);
  mkdirSync(MEDIA_DIR, { recursive: true });
  writeFileSync(join(MEDIA_DIR, `${id}.ogg`), bytes);
  db.query(
    `INSERT INTO owlery_letters (id, sender, audience, voice_media_id, voice_seconds, sent_at, deliver_at)
     VALUES ('letter_every_module_media', ?, ?, ?, 8, ?, ?)`,
  ).run(userId('Leo'), userId('Maya'), id, AT, AT);
}

function populatePeople(db: DB): void {
  const guest = createUser(db, {
    name: 'Zz Fixture Guest', username: 'zz.fixture.guest', role: 'guest', auth_kind: 'password',
    glyph: '🌻', blurb: 'A fixture guest.', sort: 50,
  });
  setGrants(db, guest.id, ['grocery', 'owlery']);
}

function populateOwlery(db: DB): void {
  const sent = new Date('2026-09-01T10:00:00.000Z');
  claimOwl(db, leo(), 2, 'Zz Fixture Owl A', sent);
  claimOwl(db, nora(), 3, 'Zz Fixture Owl B', sent);
  feedOwl(db, leo(), new Date('2026-09-01T09:00:00.000Z'));
  preenOwl(db, leo(), new Date('2026-09-01T09:05:00.000Z'));
  sendLetter(db, leo(), { audience: nora(), body_text: 'Zz fixture letter.' }, sent, 180);
  sendLetter(db, nora(), {
    audience: 'everyone',
    ink_json: JSON.stringify({ strokes: [{ p: [[10, 10], [40, 60], [80, 20]] }] }),
  }, new Date('2026-09-01T11:00:00.000Z'), 300);
}

function populateGrocery(db: DB): void {
  const item = db.query(
    `INSERT INTO grocery_items (id, name, norm_name, qty_note, state, added_by, created_at, resolved_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  item.run('item_zz_fixture_a', 'Zz fixture item A', 'zz fixture item a', '2 zz fixture units', 'active', alex(), AT, null);
  item.run('item_zz_fixture_b', 'Zz fixture item B', 'zz fixture item b', null, 'done', sam(), AT, '2026-09-01T12:00:00.000Z');
  db.query('INSERT INTO grocery_item_requests (item_id, user_id, created_at) VALUES (?, ?, ?)')
    .run('item_zz_fixture_a', nora(), '2026-09-01T10:01:00.000Z');
}

function populateTasks(db: DB): void {
  const task = 'task_seed_bed';
  const event = db.query(`INSERT INTO tasks_events(task_id,user_id,day,part,kind,step_id,done,note,by_person,actor,at,version_seq)
    VALUES (?,?,?,'morning',?,NULL,?,?,?, ?,?,(SELECT seq FROM tasks_versions WHERE task_id='task_seed_bed' ORDER BY seq DESC LIMIT 1))`);
  event.run(task, nora(), '2026-10-24', 'mark', 1, null, nora(), `user:${nora()}`, '2026-10-24T12:00:00.000Z');
  event.run(task, nora(), '2026-10-24', 'send_back', 0, 'The blanket', alex(), `user:${alex()}`, '2026-10-24T12:01:00.000Z');
  event.run(task, nora(), '2026-10-24', 'mark', 1, null, nora(), `user:${nora()}`, '2026-10-24T12:02:00.000Z');
  db.query('INSERT INTO tasks_pardons(task_id,user_id,day,by_person,at) VALUES (?,?,?,?,?)').run(task, nora(), '2026-10-23', sam(), '2026-10-24T12:03:00.000Z');
  db.query('UPDATE tasks_tasks SET worth=7 WHERE id=?').run(task);
}
