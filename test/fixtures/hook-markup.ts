/**
 * Las páginas de ajustes de la pared llevan utilidades de Tailwind. Estas pruebas miran
 * estructura y palabras, así que aquí cada lista de utilidades vuelve a sus nombres propios
 * (`wsc-row`, `btn koin-send`…), y el atributo desaparece si no tenía ninguno.
 */
import { renderToStaticMarkup as render } from 'react-dom/server';
import { WSC } from '../../client/src/screens/wall-settings/countdowns-styles.ts';
import { DN } from '../../client/src/screens/wall-settings/dinner-styles.ts';
import { WSF } from '../../client/src/screens/wall-settings/faces-styles.ts';
import { KOIN } from '../../client/src/screens/wall-settings/koin/koin-styles.ts';
import { NH } from '../../client/src/screens/wall-settings/night-styles.ts';
import { WSN } from '../../client/src/screens/wall-settings/note-styles.ts';

const LISTS = new Set<string>([WSC, DN, WSF, KOIN, NH, WSN].flatMap((styles) => Object.values(styles)));
const HOOK = /^(btn(-quiet)?|card|page-title|(wsc|wsf|dinner|koin|night|ws-note)(-[a-z-]+)?)$/;
const ENTITIES: Record<string, string> = { '&amp;': '&', '&#x27;': "'", '&quot;': '"', '&gt;': '>', '&lt;': '<' };

export const renderToStaticMarkup: typeof render = (node, options) =>
  render(node, options).replace(/ class="([^"]*)"/g, (whole, value: string) => {
    if (!LISTS.has(value.replace(/&(amp|#x27|quot|gt|lt);/g, (entity) => ENTITIES[entity]!))) return whole;
    const hooks = value.split(' ').filter((name) => HOOK.test(name));
    return hooks.length ? ` class="${hooks.join(' ')}"` : '';
  });
