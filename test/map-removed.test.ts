import { describe, expect, test } from 'bun:test';
import { navigation } from '../server/modules/index.ts';
import { WALL_DOCK, type WallDoor } from '../client/src/wall/contract.ts';

describe('the map is gone from the house', () => {
  test('navigation() carries no /map door', () => {
    expect(navigation().some((entry) => entry.href === '/map' || entry.label.toLowerCase().includes('map'))).toBe(false);
  });

  test('WallDoor is only day and family; Pat stays a button, not a door', () => {
    const doors: WallDoor[] = ['day', 'family'];
    expect(doors).toEqual(['day', 'family']);
    type ExtraDoor = Exclude<WallDoor, 'day' | 'family'>;
    const onlyTwo: [ExtraDoor] extends [never] ? true : false = true;
    expect(onlyTwo).toBe(true);
    expect(WALL_DOCK.map((door) => door.id)).toEqual(['day', 'family', 'pat']);
  });
});
