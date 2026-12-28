import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { house } from '../server/modules/house/index.ts';
import {
  REFRESH_MS,
  RETRY_MS,
  WEATHER_MAX_AGE_MS,
  panelWeather,
  resetWeatherForTests,
  skyCondition,
  weatherCoords,
  weatherSettled,
} from '../server/modules/house/weather.ts';

const DAYS = [
  '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01',
  '2027-01-02', '2027-01-03', '2027-01-04', '2027-01-05', '2027-01-06',
];

function forecast(over: Record<string, unknown> = {}) {
  return Response.json({
    current: { time: '2026-12-28T12:00', temperature_2m: 18, weather_code: 0, is_day: 1 },
    daily: {
      time: DAYS,
      weather_code: DAYS.map(() => 0),
      temperature_2m_max: DAYS.map((_, i) => 20 + i),
      temperature_2m_min: DAYS.map((_, i) => 10 + i),
    },
    ...over,
  });
}

const fetcherReturning = (response: () => Promise<Response>) => {
  const calls: string[] = [];
  const fetcher = (async (input: RequestInfo | URL) => {
    calls.push(String(input));
    return response();
  }) as typeof fetch;
  return { fetcher, calls };
};

let saved: [string, string | undefined][];

beforeEach(() => {
  saved = ['BURROW_WEATHER_LAT', 'BURROW_WEATHER_LON', 'BURROW_DEMO_MODE', 'BURROW_TZ'].map((key) => [key, process.env[key]]);
  for (const [key] of saved) delete process.env[key];
  resetWeatherForTests();
});

afterEach(() => {
  for (const [key, value] of saved) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  resetWeatherForTests();
});

describe('weather coords', () => {
  test('accepts a valid latitude and longitude and rounds nothing', () => {
    expect(weatherCoords({ BURROW_WEATHER_LAT: ' -33.45 ', BURROW_WEATHER_LON: '-70.66 ' })).toEqual({ lat: -33.45, lon: -70.66 });
  });

  test('a comma decimal, one coordinate, or an out-of-range value means no coordinates', () => {
    expect(weatherCoords({ BURROW_WEATHER_LAT: '-33,45', BURROW_WEATHER_LON: '-70.66' })).toBeNull();
    expect(weatherCoords({ BURROW_WEATHER_LAT: '-33.45' })).toBeNull();
    expect(weatherCoords({ BURROW_WEATHER_LON: '-70.66' })).toBeNull();
    expect(weatherCoords({ BURROW_WEATHER_LAT: '91', BURROW_WEATHER_LON: '-70.66' })).toBeNull();
    expect(weatherCoords({ BURROW_WEATHER_LAT: '-33.45', BURROW_WEATHER_LON: '-181' })).toBeNull();
    expect(weatherCoords({ BURROW_WEATHER_LAT: 'abc', BURROW_WEATHER_LON: '-70.66' })).toBeNull();
    expect(weatherCoords({})).toBeNull();
  });
});

describe('Open-Meteo forecast', () => {
  test('valid coordinates give the current temperature in °C and ten days', async () => {
    process.env.BURROW_WEATHER_LAT = '-33.45';
    process.env.BURROW_WEATHER_LON = '-70.66';
    process.env.BURROW_TZ = 'America/Santiago';
    const { fetcher, calls } = fetcherReturning(async () => forecast());
    const at = new Date('2026-12-28T15:00:00Z');

    expect(panelWeather(at, fetcher)).toBeUndefined();
    await weatherSettled();
    expect(calls).toHaveLength(1);

    const url = new URL(calls[0]!);
    expect(url.origin + url.pathname).toBe('https://api.open-meteo.com/v1/forecast');
    expect(url.searchParams.get('latitude')).toBe('-33.45');
    expect(url.searchParams.get('longitude')).toBe('-70.66');
    expect(url.searchParams.get('current')).toBe('temperature_2m,weather_code,is_day');
    expect(url.searchParams.get('daily')).toBe('weather_code,temperature_2m_max,temperature_2m_min');
    expect(url.searchParams.get('forecast_days')).toBe('10');
    expect(url.searchParams.get('timezone')).toBe('America/Santiago');

    const view = panelWeather(at, fetcher)!;
    expect(view.now).toMatchObject({ condition: 'sunny', temperature: 18, unit: '°C', stale: false });
    expect(view.forecast).toHaveLength(10);
    expect(view.forecast[0]).toEqual({ day: '2026-12-28', condition: 'sunny', high: 20, low: 10 });
    expect(view.forecast_at).toBe(at.toISOString());
    // Within thirty minutes no second request goes out.
    panelWeather(new Date(at.getTime() + 60_000), fetcher);
    expect(calls).toHaveLength(1);
  });

  test('bad coordinates and demo without coordinates give undefined without any request', () => {
    process.env.BURROW_DEMO_MODE = 'on';
    const { fetcher, calls } = fetcherReturning(async () => forecast());
    expect(panelWeather(new Date('2026-12-28T15:00:00Z'), fetcher)).toBeUndefined();
    expect(calls).toEqual([]);

    process.env.BURROW_WEATHER_LAT = '-33,45';
    process.env.BURROW_WEATHER_LON = '-70.66';
    expect(panelWeather(new Date('2026-12-28T15:00:00Z'), fetcher)).toBeUndefined();
    expect(calls).toEqual([]);

    process.env.BURROW_WEATHER_LAT = '91';
    expect(panelWeather(new Date('2026-12-28T15:00:00Z'), fetcher)).toBeUndefined();
    expect(calls).toEqual([]);
  });

  test('a 500 or invalid JSON keeps the last good reading, and retries after five minutes', async () => {
    process.env.BURROW_WEATHER_LAT = '-33.45';
    process.env.BURROW_WEATHER_LON = '-70.66';
    let response: () => Promise<Response> = async () => forecast();
    const { fetcher, calls } = fetcherReturning(async () => response());
    const at = new Date('2026-12-28T15:00:00Z');

    panelWeather(at, fetcher);
    await weatherSettled();
    const good = panelWeather(at, fetcher)!;
    expect(good.forecast).toHaveLength(10);

    response = async () => new Response('Server error', { status: 500 });
    panelWeather(new Date(at.getTime() + REFRESH_MS), fetcher);
    await weatherSettled();
    expect(calls).toHaveLength(2);

    const kept = panelWeather(new Date(at.getTime() + REFRESH_MS + 1_000), fetcher)!;
    expect(kept.forecast).toHaveLength(10);
    expect(kept.now).toMatchObject({ temperature: 18, stale: false });

    // Not due again until the five-minute retry window passes.
    panelWeather(new Date(at.getTime() + REFRESH_MS + RETRY_MS - 1_000), fetcher);
    expect(calls).toHaveLength(2);

    response = async () => new Response('not json', { status: 200 });
    panelWeather(new Date(at.getTime() + REFRESH_MS + RETRY_MS), fetcher);
    await weatherSettled();
    expect(calls).toHaveLength(3);
    expect(panelWeather(new Date(at.getTime() + REFRESH_MS + RETRY_MS + 1_000), fetcher)!.forecast).toHaveLength(10);
  });

  test('after two hours the reading is stale and the forecast is gone', async () => {
    process.env.BURROW_WEATHER_LAT = '-33.45';
    process.env.BURROW_WEATHER_LON = '-70.66';
    const { fetcher } = fetcherReturning(async () => new Response('Server error', { status: 500 }));
    const at = new Date('2026-12-28T15:00:00Z');
    resetWeatherForTests();
    const good = fetcherReturning(async () => forecast());
    panelWeather(at, good.fetcher);
    await weatherSettled();
    expect(panelWeather(at, good.fetcher)!.forecast).toHaveLength(10);

    // Refresh fails at +30m, +35m, ... and the first good read keeps aging.
    let cursor = at.getTime();
    for (let i = 0; i < 20; i++) {
      cursor += RETRY_MS;
      panelWeather(new Date(cursor), fetcher);
      await weatherSettled();
    }
    const old = panelWeather(new Date(at.getTime() + WEATHER_MAX_AGE_MS + 1_000), good.fetcher)!;
    expect(old.now?.stale).toBe(true);
    expect(old.forecast).toEqual([]);
    expect(old.forecast_at).toBeNull();
  });

  test('absent days are omitted and an absent high becomes null, never 0°', async () => {
    process.env.BURROW_WEATHER_LAT = '-33.45';
    process.env.BURROW_WEATHER_LON = '-70.66';
    const { fetcher } = fetcherReturning(async () => forecast({
      daily: {
        time: ['2026-12-28', '2026-12-29', '2026-12-30'],
        weather_code: [0, null, 3],
        temperature_2m_max: [null, null, 15],
        temperature_2m_min: [10, null, 8],
      },
    }));
    const at = new Date('2026-12-28T15:00:00Z');
    panelWeather(at, fetcher);
    await weatherSettled();
    const view = panelWeather(at, fetcher)!;
    expect(view.forecast).toEqual([
      { day: '2026-12-28', condition: 'sunny', high: null, low: 10 },
      { day: '2026-12-30', condition: 'cloudy', high: 15, low: 8 },
    ]);
  });

  test('the house panel block carries the weather', async () => {
    process.env.BURROW_WEATHER_LAT = '-33.45';
    process.env.BURROW_WEATHER_LON = '-70.66';
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async () => forecast()) as unknown as typeof fetch;
    try {
      const at = new Date('2026-12-28T15:00:00Z');
      const ctx = { db: null as never, userId: '', today: at, ip: '127.0.0.1' };
      expect(house.panel!(ctx)).toEqual({});
      await weatherSettled();
      expect(house.panel!(ctx)).toMatchObject({
        weather: { now: { temperature: 18, unit: '°C', stale: false }, forecast: expect.any(Array) },
      });
    } finally {
      globalThis.fetch = realFetch;
    }
  });

  test('WMO codes map to the sky names the wall draws', () => {
    expect(skyCondition(0, 1)).toBe('sunny');
    expect(skyCondition(0, 0)).toBe('clear-night');
    for (const code of [1, 2]) expect(skyCondition(code, 1), String(code)).toBe('partlycloudy');
    expect(skyCondition(3, 1)).toBe('cloudy');
    for (const code of [45, 48]) expect(skyCondition(code, 1), String(code)).toBe('fog');
    for (const code of [51, 53, 55, 56, 57, 61, 63, 80, 81]) expect(skyCondition(code, 1), String(code)).toBe('rainy');
    for (const code of [65, 82]) expect(skyCondition(code, 1), String(code)).toBe('pouring');
    for (const code of [66, 67]) expect(skyCondition(code, 1), String(code)).toBe('snowy-rainy');
    for (const code of [71, 73, 75, 77, 85, 86]) expect(skyCondition(code, 1), String(code)).toBe('snowy');
    expect(skyCondition(95, 1)).toBe('lightning');
    for (const code of [96, 99]) expect(skyCondition(code, 1), String(code)).toBe('lightning-rainy');
    expect(skyCondition(123, 1)).toBe('');
  });
});
