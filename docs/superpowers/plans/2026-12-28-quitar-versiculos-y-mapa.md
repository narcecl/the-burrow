# Plan: quitar versículos y mapa

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (o superpowers:subagent-driven-development). Los pasos usan `- [ ]`.

**Goal:** eliminar `scriptorium` y `map`, conservando temporizadores y clima.
**Architecture:** rescatar lo compartido a `server/lib/` y a un módulo nuevo `server/modules/house/`, y recién entonces borrar. Cada tarea termina en verde y con un commit.
**Tech Stack:** Bun, TypeScript, React, SQLite, Open-Meteo.
**Spec:** `docs/superpowers/specs/2026-12-28-quitar-versiculos-y-mapa-design.md`

## Global Constraints
- Rama `quitar-versiculos-y-mapa`, nunca `main`. Antes de todo: `export PATH="$HOME/.bun/bin:$PATH"`.
- Tests: `bun --no-env-file test` (el `.env` local rompe la suite).
- Pantalla 1920×1080 sin scroll, botones de 64 px o más, texto de 20 px o más, toda escritura auditada.
- Clima en °C, sin datos inventados. Sin Tailwind, traducción ni rediseño.
- Sin migraciones de borrado: la base se regenera con `bun run reset-family --yes`.

## Review Focus
- Open-Meteo caído o con respuesta inválida: la app sigue, y el dato de más de 2 h deja de mostrarse (Tarea 3).
- Coordenadas mal escritas (`-33,45`, solo una, fuera de rango): no hay clima ni petición (Tarea 3).
- `BURROW_DEMO_MODE=on` sin coordenadas: no aparece clima falso (Tarea 3).
- Días o temperaturas ausentes en el pronóstico: se omiten, nunca se muestra 0° (Tarea 3).
- Base antigua con tablas de lo eliminado: el servidor arranca y exporta igual (Tarea 5).

## Tarea 0: preparar
- [ ] `git switch -c quitar-versiculos-y-mapa && git restore .env.example`
- [ ] `bunx tsc --noEmit` sale con 0; `bun --no-env-file test` sin fallas (si hay, anotarlas antes de seguir).
- [ ] Commit del spec y de este plan (copiado a `docs/superpowers/plans/2026-12-28-quitar-versiculos-y-mapa.md`).

## Tarea 1: rescatar el cálculo del día
**Files:** mover `server/modules/scriptorium/day.ts` a `server/lib/day.ts`; actualizar sus imports (`admin.ts`, `ai.ts`, `owlery/index.ts`, `scriptorium/`).
**Produces:** `dayKey` con la misma firma.
- [ ] Mover, actualizar imports, `bunx tsc --noEmit` sale con 0.
- [ ] `bun --no-env-file test` sin fallas. Commit.

## Tarea 2: módulo `house` con temporizadores
**Files:** crear `server/modules/house/index.ts`; mover `map/timer-start.ts` a `house/`; modificar `server/module.ts`, `server/modules/index.ts`, `server/app.ts`, `server/ha.ts`, `client/src/wall/timer-start/calls.ts`.
**Produces:** `export const house: BurrowModule` (`id: 'house'`, `migrations: []`, `routes: []`, `exportContent: () => []`). `nav` pasa a ser opcional y `navigation()` omite módulos sin él.
Rutas: `/api/panel/m/house/timer-start` y `/timer-cancel` (el spec decía `timers/*`; estos son los nombres reales). Auditoría: `house.panel.timer.start` y `.cancel`.
- [ ] Test en `test/house-timers.test.ts`: en modo demo, POST a `timer-start` responde 200 `{ ok: true }` y audita `house.panel.timer.start`; desde una IP fuera de `BURROW_WALL_NETS` se rechaza; `navigation()` no incluye `house`. Correrlo: falla.
- [ ] Implementar; quitar de `app.ts` el alias demo `/timers/start` y del mapa la entrada de temporizadores.
- [ ] Actualizar imports y URLs en los tests de temporizadores y `demo-mode.test.ts`. Suite sin fallas. Commit.

## Tarea 3: clima desde Open-Meteo
**Files:** crear `server/modules/house/weather.ts` y `test/house-weather.test.ts`; modificar `house/index.ts`, `client/src/api.ts`, `wall/WallPage.tsx`, `wall/home/HomeBoard.tsx`; borrar `map/weather.ts`, `map-weather.test.ts`.
**Produces:** `weatherCoords(env): { lat: number; lon: number } | null`; `panelWeather(at: Date, fetcher?: typeof fetch): WeatherView | undefined` (misma forma `WeatherView` de hoy). El panel entrega `blocks.house.weather`.
- [ ] Tests con `fetcher` falso: `lat -33.45, lon -70.66` da `temperature: 18`, `unit: '°C'`, 10 días; `-33,45`, latitud 91 o una sola coordenada dan `undefined` sin llamar; demo sin coordenadas da `undefined`; error 500 o JSON inválido conserva el último dato; pasadas 2 h no se muestra como actual; `high` ausente queda `null`.
- [ ] Implementar: `GET https://api.open-meteo.com/v1/forecast` con `current=temperature_2m,weather_code,is_day`, `daily=weather_code,temperature_2m_max,temperature_2m_min`, `forecast_days=10`, `timezone=BURROW_TZ`. Refresco 30 min, reintento 5 min, sin bloquear la lectura del panel.
- [ ] Códigos WMO a las claves de `sky.ts`: 0 `sunny`/`clear-night`; 1–2 `partlycloudy`; 3 `cloudy`; 45,48 `fog`; 51–57,61,63,80,81 `rainy`; 65,82 `pouring`; 66,67 `snowy-rainy`; 71–77,85,86 `snowy`; 95 `lightning`; 96,99 `lightning-rainy`.
- [ ] Ajustar `wall-weather.test.tsx` y quitar `ha-weather-forecast.test.ts` solo si el método de `ha.ts` queda sin uso (y quitar ambos). Suite sin fallas. Commit.

## Tarea 4: borrar el mapa
**Files:** borrar `server/modules/map/`, `client/src/screens/{Map,KeeperMap,PanelMap,MapMusic,MapDinner}.tsx` y `map-*`, `client/src/wall/map/`, `wall/views/WallHouse.tsx`, `client/public/map/`, `tools/map/`, `test/map-*`, `test/wall-map-*`.
Modificar: `modules/index.ts`, `demo/index.ts`, `admin.ts`, `auth.ts`, `nav.ts`, `App.tsx`, `api.ts`, `wall/contract.ts`, `tools/verify-custom.ts` (quitar el chequeo `map`).
- [ ] Test: `navigation()` no tiene `/map` y `WallDoor` queda en `'day' | 'family'` (más "Pat", que no es puerta).
- [ ] Borrar y seguir los errores de `tsc` hasta 0. Un test compartido se edita; solo se borra si trata exclusivamente del mapa.
- [ ] `bun --no-env-file test` y `bun run build` sin errores. Commit.

## Tarea 5: borrar los versículos
**Files:** borrar `server/modules/scriptorium/`, `client/src/screens/remembrall/` y sus pantallas (`Review`, `GuidedReview`, `DeckBrowser`, `Shelf`, `Stats`, `Illuminator`, `CardFace`) tras confirmar que nada más las usa; `server/daily-habits.ts`; `data/family-{verses,catechism}.md`; `tools/{optimize,regenerate-ladders}.ts`; `test/{remembrall,guided,illuminator,ladder,optimize}*`.
Modificar: `app.ts`, `media.ts`, `seed.ts`, `admin.ts`, `auth.ts`, `ai.ts` (borrar si queda sin consumidores), `restore-drill.ts`, `restore-precheck.ts`, `nav.ts`, `App.tsx`, `api.ts`, `tasks/index.ts`.
- [ ] Test: con una base que tiene una tabla sobrante `scriptorium_decks`, `createApp` arranca y la exportación termina; `MOBILE_PINNED_HREFS` es `['/', '/grocery', '/tasks', '/owlery']` con etiqueta `Groceries`.
- [ ] Borrar y seguir `tsc` hasta 0; suite sin fallas. Commit.

## Tarea 6: pantalla de cocina
**Files:** `client/src/wall/home/places.ts`, `HomeBoard.tsx`, `wall.css`, `wall/contract.ts`.
- [ ] Maqueta en `var/mockup-draft.html` (regla de AGENTS.md) y **esperar tu aprobación**.
- [ ] Valores propuestos: foto `height: 688`, foto junto a la nota `height: 684`, nota `height: 420`; fuera `WALL_CARDS.verse`; barra inferior con 3 botones de igual ancho; subtítulo de Familia `tasks`.
- [ ] Ajustar los tests de geometría a esos valores; suite sin fallas. Commit.

## Tarea 7: documentación y cierre
**Files:** `.env.example`, `.env`, `README.md`, `AGENTS.md`, `PROMPTS.md`, `GLOSSARY.md`, `package.json`, `examples/`, `docs/`.
- [ ] Agregar `BURROW_WEATHER_LAT/LON`, quitar `BURROW_WEATHER_ENTITY` y claves sin uso; quitar dependencias sin ningún import; `bun install`.
- [ ] `bunx tsc --noEmit`, `bun run verify-custom`, `bun run build`, `bun --no-env-file test`: sin errores.
- [ ] `bun run reset-family --yes && bun run export && bun run restore-drill && bun run roundtrip`.
- [ ] Con tus coordenadas, en el navegador: clima real; temporizador de 1 minuto que suena y otro cancelado; `/panel` sin scroll. Commit.

## Cómo ejecutarlo
- **Directo (recomendado):** lo hago en esta sesión y un revisor revisa la rama al final. Las tareas van en cadena.
- **Con subagentes:** uno por tarea, cada una revisada. Más minucioso y más caro.
