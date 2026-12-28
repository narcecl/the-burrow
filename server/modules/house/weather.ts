/**
 * The kitchen wall's weather, from Open-Meteo.
 *
 * Coordinates come from `BURROW_WEATHER_LAT` and `BURROW_WEATHER_LON`; without
 * both (or with a malformed or out-of-range value) there is no weather at all
 * and no request goes out. The response is kept in memory and refreshed every
 * thirty minutes, with a five-minute retry after a failure. A failed read
 * keeps the last good sample, which stops being current after two hours.
 */

import { dayKey } from '../../lib/day.ts';
import { houseTimeZone } from '../calendar/time.ts';

export type WeatherDayView = { day: string; condition: string; high: number | null; low: number | null };

export type WeatherView = {
  now: { condition: string; temperature: number | null; unit: string | null; observed_at: string | null; stale: boolean } | null;
  forecast: WeatherDayView[];
  forecast_at: string | null;
};

/** Weather older than this is not current. */
export const WEATHER_MAX_AGE_MS = 2 * 60 * 60 * 1_000;
/** How often the forecast is refreshed. */
export const REFRESH_MS = 30 * 60 * 1_000;
/** How soon a failed read is retried. */
export const RETRY_MS = 5 * 60 * 1_000;
export const FORECAST_DAYS = 10;

const COORDINATE = /^-?\d+(?:\.\d+)?$/;

/** The weather coordinates from the environment, or null when absent, malformed or out of range. */
export function weatherCoords(env: Record<string, string | undefined> = process.env): { lat: number; lon: number } | null {
  const latRaw = env.BURROW_WEATHER_LAT?.trim();
  const lonRaw = env.BURROW_WEATHER_LON?.trim();
  if (!latRaw || !lonRaw) return null;
  if (!COORDINATE.test(latRaw) || !COORDINATE.test(lonRaw)) return null;
  const lat = Number(latRaw);
  const lon = Number(lonRaw);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
  return { lat, lon };
}

/** Open-Meteo's WMO weather code as one of the sky names the wall draws; '' for an unknown code. */
export function skyCondition(code: unknown, isDay: unknown): string {
  if (typeof code !== 'number' || !Number.isInteger(code)) return '';
  switch (code) {
    case 0: return isDay === 0 ? 'clear-night' : 'sunny';
    case 1: case 2: return 'partlycloudy';
    case 3: return 'cloudy';
    case 45: case 48: return 'fog';
    case 51: case 53: case 55: case 56: case 57:
    case 61: case 63: case 80: case 81: return 'rainy';
    case 65: case 82: return 'pouring';
    case 66: case 67: return 'snowy-rainy';
    case 71: case 73: case 75: case 77: case 85: case 86: return 'snowy';
    case 95: return 'lightning';
    case 96: case 99: return 'lightning-rainy';
    default: return '';
  }
}

type Sample = { condition: string; temperature: number | null; days: WeatherDayView[] };
type Held = { key: string; sample: Sample | null; fetchedAt: number | null; triedAt: number | null; ok: boolean; reading?: Promise<void> };

let held: Held = { key: '', sample: null, fetchedAt: null, triedAt: null, ok: false };

const finite = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && Math.abs(value) < 200 ? value : null;

function parseSample(answer: unknown): Sample | null {
  if (!answer || typeof answer !== 'object' || Array.isArray(answer)) return null;
  const record = answer as { current?: unknown; daily?: unknown };
  const current = record.current && typeof record.current === 'object' && !Array.isArray(record.current)
    ? record.current as Record<string, unknown>
    : null;
  const condition = skyCondition(current?.weather_code, current?.is_day);
  const temperature = finite(current?.temperature_2m);
  const daily = record.daily && typeof record.daily === 'object' && !Array.isArray(record.daily)
    ? record.daily as Record<string, unknown>
    : null;
  const times = Array.isArray(daily?.time) ? daily.time : [];
  const codes = Array.isArray(daily?.weather_code) ? daily.weather_code : [];
  const highs = Array.isArray(daily?.temperature_2m_max) ? daily.temperature_2m_max : [];
  const lows = Array.isArray(daily?.temperature_2m_min) ? daily.temperature_2m_min : [];
  const days: WeatherDayView[] = [];
  for (let i = 0; i < times.length; i++) {
    const day = times[i];
    if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    const sky = skyCondition(codes[i], 1);
    const high = finite(highs[i]);
    const low = finite(lows[i]);
    if (sky === '' && high === null && low === null) continue;
    days.push({ day, condition: sky, high, low });
  }
  const hasNow = condition !== '' || temperature !== null;
  if (!hasNow && days.length === 0) return null;
  return { condition, temperature, days };
}

function forecastUrl({ lat, lon }: { lat: number; lon: number }): string {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(lat));
  url.searchParams.set('longitude', String(lon));
  url.searchParams.set('current', 'temperature_2m,weather_code,is_day');
  url.searchParams.set('daily', 'weather_code,temperature_2m_max,temperature_2m_min');
  url.searchParams.set('forecast_days', String(FORECAST_DAYS));
  url.searchParams.set('timezone', houseTimeZone());
  return url.toString();
}

function due(entry: Held, atMs: number): boolean {
  if (entry.reading) return false;
  if (entry.triedAt === null) return true;
  return atMs - entry.triedAt >= (entry.ok ? REFRESH_MS : RETRY_MS);
}

function startRead(entry: Held, coords: { lat: number; lon: number }, atMs: number, fetcher: typeof fetch): void {
  entry.triedAt = atMs;
  entry.reading = (async () => {
    const response = await fetcher(forecastUrl(coords));
    if (!response.ok) throw new Error(`Open-Meteo answered ${response.status}`);
    const sample = parseSample(await response.json());
    if (!sample) throw new Error('Open-Meteo answered without weather');
    if (held === entry) {
      entry.sample = sample;
      entry.fetchedAt = atMs;
      entry.ok = true;
    }
  })()
    .catch(() => { if (held === entry) entry.ok = false; })
    .finally(() => { if (held === entry) entry.reading = undefined; });
}

/**
 * The wall panel's weather at `at`, or undefined without valid coordinates or
 * a first good reading. A due refresh starts in the background and never
 * blocks this read.
 */
export function panelWeather(at: Date, fetcher: typeof fetch = fetch): WeatherView | undefined {
  const coords = weatherCoords();
  if (!coords) return undefined;
  const key = `${coords.lat},${coords.lon}`;
  if (held.key !== key) held = { key, sample: null, fetchedAt: null, triedAt: null, ok: false };
  const atMs = at.getTime();
  if (due(held, atMs)) startRead(held, coords, atMs, fetcher);
  if (!held.sample || held.fetchedAt === null) return undefined;

  const age = atMs - held.fetchedAt;
  const stale = age > WEATHER_MAX_AGE_MS || age < -60_000;
  const fresh = !stale;
  const today = dayKey(at);
  const forecast = fresh
    ? held.sample.days.filter((day) => day.day >= today).slice(0, FORECAST_DAYS)
    : [];
  const observedAt = new Date(held.fetchedAt).toISOString();
  const hasNow = held.sample.condition !== '' || held.sample.temperature !== null;
  return {
    now: hasNow
      ? { condition: held.sample.condition, temperature: held.sample.temperature, unit: '°C', observed_at: observedAt, stale }
      : null,
    forecast,
    forecast_at: forecast.length ? observedAt : null,
  };
}

/** The read in flight, if any; for tests. */
export function weatherSettled(): Promise<void> {
  return held.reading ?? Promise.resolve();
}

/** Forget the held sample; for tests. */
export function resetWeatherForTests(): void {
  held = { key: '', sample: null, fetchedAt: null, triedAt: null, ok: false };
}
