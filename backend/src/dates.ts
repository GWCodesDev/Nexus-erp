import { env } from './config/env.js';

// O servidor roda em UTC. Os dias do sistema seguem o fuso da empresa.
const local = new Intl.DateTimeFormat('en-CA', {
  timeZone: env.APP_TIMEZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

function parts(date: Date) {
  return Object.fromEntries(local.formatToParts(date).map(({ type, value }) => [type, value]));
}

/** Dia no fuso da empresa, como 2026-12-24. */
export function dayOf(date: Date) {
  const { year, month, day } = parts(date);
  return `${year}-${month}-${day}`;
}

export function addDays(day: string, amount: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

/** Instante em que o dia começa no fuso da empresa. */
export function startOfDay(day: string) {
  const utc = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(utc.getTime())) return utc;

  const { year, month, day: d, hour, minute, second } = parts(utc);
  const shown = Date.UTC(+year, +month - 1, +d, +hour, +minute, +second);
  return new Date(utc.getTime() * 2 - shown);
}

/** Último milissegundo do dia no fuso da empresa. */
export function endOfDay(day: string) {
  const start = startOfDay(day);
  if (Number.isNaN(start.getTime())) return start;
  return new Date(startOfDay(addDays(day, 1)).getTime() - 1);
}
