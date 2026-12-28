# Diseño: quitar versículos y mapa

Fecha: 2026-12-28 · Estado: pendiente de aprobación

## Intención

El proyecto está hecho a la medida de la casa de su autor. Se eliminan las dos funciones que no sirven en esta casa (memorización de versículos y mapa de la casa) para quedar con una base más chica antes de rehacer el front.

## Objetivos

- Eliminar de raíz `scriptorium` (versículos) y `map` (mapa): código, pantallas, tests, tablas, assets y documentación.
- Conservar los temporizadores de la pantalla de cocina.
- Conservar el clima, alimentado por una API pública, en °C.
- Dejar la integración con Home Assistant en el código, sin configurar, por si sirve más adelante.

## Fuera de alcance

- Tailwind, shadcn o cualquier rediseño (siguiente vuelta).
- Traducción al español.
- Integrar los HomePod.
- Cambiar calendario, tareas, compras, correo, fotos o música.

Sería un fracaso: que quede código muerto de lo eliminado, que dejen de funcionar temporizadores o clima, o que la limpieza se convierta en un rediseño.

## Enfoques considerados

| Enfoque | A favor | En contra |
|---|---|---|
| **A. Eliminar de raíz (elegido)** | Base chica; después se migra a Tailwind solo lo que se usa | Más trabajo; cuesta traer cambios del repositorio original |
| B. Solo desconectar los módulos | Rápido y reversible | Queda código muerto |
| C. Proyecto nuevo | Diseño limpio | Mucho más trabajo; se pierde lo que funciona |

Elegido A porque el paso siguiente es rehacer el front.

## Qué se rescata antes de borrar

| Hoy vive en | Qué es | Adónde va |
|---|---|---|
| `server/modules/map/timer-start.ts` | Iniciar y cancelar temporizadores | Módulo nuevo y pequeño `house` (temporizadores y clima) |
| `server/modules/map/weather.ts` | Clima del encabezado | Módulo `house` |
| `server/modules/scriptorium/day.ts` | Cálculo del día, usado por correo, administración e IA | `server/lib/` |

Las rutas pasan de `/api/panel/m/map/timers/*` a `/api/panel/m/house/timers/*`, y el clima deja de ir dentro del bloque `map` del panel. `house` no aparece en el menú ni crea tablas. Se mantienen las mismas restricciones de red local y la auditoría.

## Clima

- Fuente: [Open-Meteo](https://open-meteo.com), gratuito y sin clave.
- Configuración: `BURROW_WEATHER_LAT` y `BURROW_WEATHER_LON` en `.env`. Basta la ubicación aproximada (la comuna); es el único dato que sale de la casa. Zona horaria: `BURROW_TZ`.
- Muestra la condición actual, la temperatura en °C y el pronóstico de 10 días, con la misma forma de datos que usa hoy la pantalla (`WeatherView`). Los códigos de Open-Meteo se traducen a las condiciones que los íconos ya entienden.
- Se consulta desde el servidor cada 30 minutos. Si falla, reintenta a los 5 minutos y, pasadas 2 horas sin datos, la pantalla no muestra clima viejo como actual.
- Sin coordenadas no hay clima. No se muestra clima inventado.
- Se quita `BURROW_WEATHER_ENTITY` (clima vía Home Assistant). Se puede recuperar del historial de git.

## Home Assistant y música

- `server/ha.ts` y su uso en otros módulos se quedan. Sin `BURROW_HASS_*` no se conecta.
- Los controles de la casa (luces, cámaras, TV, hechizos, llamado a cenar) se van con el mapa.
- La tarjeta de música no cambia y sigue en modo demostración.

## Pantalla y menú

- Se quita el botón "La casa"; quedan "El día", "Familia" (subtítulo solo `tasks`) y "Pat".
- Se quita la tarjeta del versículo; la nota y la foto crecen para ocupar su espacio, sin otros movimientos.
- En el menú se van "Scripture & memory" y el mapa. En la barra del teléfono, "Anki" se reemplaza por compras.
- "Pat" (asistente de voz) se queda como está.

## Limpieza asociada

- Permisos `scriptorium:keeper` y `map:keeper`, y las secciones de ambos en administración y estadísticas.
- Los hábitos diarios que solo aportaban los versículos (`dailyHabits`).
- IA (`server/ai.ts`), manejo de medios, datos de demostración y carga inicial: la parte que solo servía a lo eliminado.
- Dependencias que queden sin ningún import.
- `data/family-verses.md`, `data/family-catechism.md`, ejemplos, `tools/` y `verify-custom` (hoy valida el mapa).
- README, AGENTS.md, PROMPTS.md y GLOSSARY.md.
- Restaurar `.env.example` (con las claves nuevas y sin las que sobran).

## Restricciones

- Trabajar en una rama, no en `main`.
- La base actual solo tiene datos de demostración: se regenera con `bun run reset-family --yes`, que archiva la anterior. No se escriben migraciones para borrar tablas.
- Se mantienen las reglas de AGENTS.md (pantalla fija 1920×1080 sin scroll, botones de 64 px, auditoría).

## Cómo se comprueba

- `bunx tsc --noEmit`, `bun run verify-custom` y `bun run build` sin errores.
- `bun --no-env-file test` sin fallas. Los tests de lo eliminado se borran; los de temporizadores y clima se adaptan. (Con el `.env` cargado fallan 182 tests hoy, por la configuración local; no se corrige aquí.)
- `bun run seed && bun run export && bun run restore-drill && bun run roundtrip`.
- En el navegador: iniciar y cancelar un temporizador sin Home Assistant, ver que suena al terminar, ver clima real y revisar `/panel` a 1920×1080.

## Queda a criterio de quien implemente

Orden de los borrados, nombres internos y organización de los archivos de `house`.

## Decisiones mías, para revisar

1. Crear el módulo `house`.
2. Clima solo por Open-Meteo, quitando la vía Home Assistant.
3. Nota y foto ocupan el espacio del versículo.
4. Compras reemplaza a "Anki" en la barra del teléfono.
5. "Pat" y la música se quedan como están.
