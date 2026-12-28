import type { BurrowModule } from '../../module.ts';
import * as timerStart from './timer-start.ts';
import { panelWeather } from './weather.ts';

/**
 * The House: the kitchen wall's timers and weather.
 *
 * Not a room in the navigation and holds no tables of its own; its routes are
 * LAN-only wall routes under `/api/panel/m/house/*`.
 */
export const house: BurrowModule = {
  id: 'house',
  title: 'The House',
  migrations: [],
  routes: [],
  widget: () => undefined,
  panel: (ctx) => {
    const weather = panelWeather(ctx.today);
    return weather ? { weather } : {};
  },
  panelApi: (ctx) => timerStart.timerStartPanelApi(ctx),
  exportContent: () => [],
};
