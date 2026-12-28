export type TaskRule = {
  freq: 'once';
  date?: string;
} | {
  freq: 'daily';
  interval: number;
  until?: string;
} | {
  freq: 'weekly';
  interval: number;
  weekdays: number[];
  until?: string;
} | {
  freq: 'monthly';
  interval: number;
  monthday: number;
  until?: string;
} | {
  freq: 'monthly';
  interval: number;
  ordinal: number;
  weekday: number;
  until?: string;
};
const days = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const ordinals = ['último', 'primer', 'segundo', 'tercer', 'cuarto', 'quinto'];
const DAYS_RE = 'domingo|lunes|martes|miércoles|jueves|viernes|sábado';
const DAY_LIST_RE = `(?:${DAYS_RE})(?:(?:, | y )(?:${DAYS_RE}))*`;
const ORDINAL_RE = 'último|primer|segundo|tercer|cuarto|quinto';
const joinEs = (items: string[]): string =>
  items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;
const weekdaysFrom = (list: string): number[] =>
  list.split(/, | y /).map((d) => days.indexOf(d));
export function ruleSignature(rule:TaskRule):string {
  if(rule.freq==='once')return JSON.stringify(['once',rule.date??null]);
  const details=rule.freq==='weekly'?[...rule.weekdays].sort():rule.freq==='monthly'?('monthday' in rule?[rule.monthday]:[rule.ordinal,rule.weekday]):[];
  return JSON.stringify([rule.freq,rule.interval,details,rule.until??null]);
}
export function ruleWords(rule: TaskRule): string {
  if (rule.freq === 'once')
    return rule.date ? `una vez el ${rule.date}` : 'una vez';
  let words: string;
  const n = rule.interval;
  if (rule.freq === 'daily')
    words = n === 1 ? 'cada día' : n === 2 ? 'día por medio' : `cada ${n} días`;
  else if (rule.freq === 'weekly') {
    if (n === 1 && JSON.stringify(rule.weekdays) === '[1,2,3,4,5]')
      words = 'días de semana';
    else if (n === 1)
      words = `cada ${joinEs(rule.weekdays.map((d) => days[d]!))}`;
    else
      words = `cada ${n} semanas el ${joinEs(rule.weekdays.map((d) => days[d]!))}`;
  }
  else {
    const prefix = n === 1 ? 'cada mes' : `cada ${n} meses`;
    words = 'monthday' in rule
      ? `${prefix} el día ${rule.monthday}`
      : `${prefix} el ${ordinals[rule.ordinal === -1 ? 0 : rule.ordinal]} ${days[rule.weekday]}`;
  }
  return words + (rule.until ? ` hasta ${rule.until}` : '');
}
const EN_DAYS: Record<string, string> = {
  Sunday: 'domingo', Monday: 'lunes', Tuesday: 'martes', Wednesday: 'miércoles',
  Thursday: 'jueves', Friday: 'viernes', Saturday: 'sábado',
};
const EN_ORDINALS: Record<string, string> = {
  last: 'último', first: 'primer', second: 'segundo', third: 'tercer', fourth: 'cuarto', fifth: 'quinto',
};
function englishRuleWords(input: string): string {
  const norm = input.trim().replace(/\s+/g, ' ').replace(/ until /g, ' hasta ');
  const split = norm.split(' hasta ');
  let text = split[0] ?? '';
  const until = split[1];
  if (text === 'once') text = 'una vez';
  else if (text === 'every day') text = 'cada día';
  else if (text === 'every other day') text = 'día por medio';
  else if (text === 'weekdays') text = 'días de semana';
  else {
    let m: RegExpMatchArray | null;
    const dayList = (list: string) => list.split(/ and |, /).map((d) => EN_DAYS[d] ?? d).join(' y ');
    if ((m = text.match(/^once on (\d{4}-\d{2}-\d{2})$/))) text = `una vez el ${m[1]}`;
    else if ((m = text.match(/^every (\d+) days$/))) text = `cada ${m[1]} días`;
    else if ((m = text.match(/^every other ((?:Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)(?: and (?:Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday))*)/))) text = `cada 2 semanas el ${dayList(m[1]!)}`;
    else if ((m = text.match(/^every (\d+) weeks on ((?:Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)(?: and (?:Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday))*)/))) text = `cada ${m[1]} semanas el ${dayList(m[2]!)}`;
    else if ((m = text.match(/^every ((?:Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)(?: and (?:Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday))*)/))) text = `cada ${dayList(m[1]!)}`;
    else if ((m = text.match(/^every month on day (\d+)$/))) text = `cada mes el día ${m[1]}`;
    else if ((m = text.match(/^every (\d+) months on day (\d+)$/))) text = `cada ${m[1]} meses el día ${m[2]}`;
    else if ((m = text.match(/^every month on the (last|first|second|third|fourth|fifth) (Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)$/))) text = `cada mes el ${EN_ORDINALS[m[1]!]} ${EN_DAYS[m[2]!]}`;
    else if ((m = text.match(/^every (\d+) months on the (last|first|second|third|fourth|fifth) (Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)$/))) text = `cada ${m[1]} meses el ${EN_ORDINALS[m[2]!]} ${EN_DAYS[m[3]!]}`;
  }
  return until ? `${text} hasta ${until}` : text;
}
export function parseRule(input: string): TaskRule {
  const text = englishRuleWords(input).trim().replace(/\s+/g, ' ');
  const pieces = text.split(' hasta ');
  if (pieces.length > 2)
    throw new Error('elige una sola fecha de fin');
  const [body, until] = pieces;
  let rule: TaskRule;
  let m: RegExpMatchArray | null;
  if (body === 'una vez')
    rule = { freq: 'once' };
  else if ((m = body!.match(/^una vez el (\d{4}-\d{2}-\d{2})$/)))
    rule = { freq: 'once', date: m[1]! };
  else if (body === 'día por medio')
    rule = { freq: 'daily', interval: 2 };
  else if (body === 'cada día' || (m = body!.match(/^cada (\d+) días$/)))
    rule = { freq: 'daily', interval: body === 'cada día' ? 1 : Number(m![1]) };
  else if (body === 'días de semana')
    rule = { freq: 'weekly', interval: 1, weekdays: [1, 2, 3, 4, 5] };
  else if ((m = body!.match(new RegExp(`^cada (${DAY_LIST_RE})$`))))
    rule = { freq: 'weekly', interval: 1, weekdays: weekdaysFrom(m[1]!) };
  else if ((m = body!.match(new RegExp(`^cada (\\d+) semanas el (${DAY_LIST_RE})$`))))
    rule = { freq: 'weekly', interval: Number(m[1]), weekdays: weekdaysFrom(m[2]!) };
  else if ((m = body!.match(new RegExp(`^cada (mes|\\d+ meses) el (?:día (\\d+)|(${ORDINAL_RE}) (${DAYS_RE}))$`)))) {
    const interval = m[1] === 'mes' ? 1 : Number(m[1]!.split(' ')[0]);
    rule = m[2]
      ? { freq: 'monthly', interval, monthday: Number(m[2]) }
      : { freq: 'monthly', interval, ordinal: ordinals.indexOf(m[3]!) === 0 ? -1 : ordinals.indexOf(m[3]!), weekday: days.indexOf(m[4]!) };
  }
  else
    throw new Error('elige cada cuánto se repite');
  if (until) {
    if (rule.freq === 'once')
      throw new Error('una tarea de una sola vez no tiene fecha de fin');
    rule = { ...rule, until };
  }
  return validateRule(rule);
}
export function validTaskDay(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}
export function validateRule(value: unknown): TaskRule {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('elige cada cuánto se repite');
  const r = value as Record<string, unknown>;
  let keys: string[];
  if (r.freq === 'once') {
    keys = ['freq', 'date'];
    if (r.date !== undefined && !validTaskDay(r.date))
      throw new Error('elige una fecha válida');
  }
  else {
    if (!Number.isInteger(r.interval) || Number(r.interval) < 1 || Number(r.interval) > 365)
      throw new Error('el intervalo debe ser de 1 a 365');
    if (r.until !== undefined && !validTaskDay(r.until))
      throw new Error('elige una fecha de fin válida');
    if (r.freq === 'daily')
      keys = ['freq', 'interval', 'until'];
    else if (r.freq === 'weekly') {
      keys = ['freq', 'interval', 'weekdays', 'until'];
      if (!Array.isArray(r.weekdays) || !r.weekdays.length || new Set(r.weekdays).size !== r.weekdays.length || r.weekdays.some(d => !Number.isInteger(d) || d < 0 || d > 6))
        throw new Error('elige los días de la semana');
    }
    else if (r.freq === 'monthly') {
      if ('monthday' in r) {
        keys = ['freq', 'interval', 'monthday', 'until'];
        if (!Number.isInteger(r.monthday) || Number(r.monthday) < 1 || Number(r.monthday) > 31)
          throw new Error('elige un día del mes');
      }
      else {
        keys = ['freq', 'interval', 'ordinal', 'weekday', 'until'];
        if (![-1, 1, 2, 3, 4, 5].includes(Number(r.ordinal)) || !Number.isInteger(r.ordinal) || !Number.isInteger(r.weekday) || Number(r.weekday) < 0 || Number(r.weekday) > 6)
          throw new Error('elige un día de la semana del mes');
      }
    }
    else
      throw new Error('elige cada cuánto se repite');
  }
  if (Object.keys(r).some(k => !keys.includes(k)))
    throw new Error('campo de repetición desconocido');
  return value as TaskRule;
}
