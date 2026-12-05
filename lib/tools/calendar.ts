import { Temporal } from '@js-temporal/polyfill';

function calendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) {
    throw new RangeError('1년부터 9999년 사이의 날짜를 입력해 주세요.');
  }
  return Temporal.PlainDate.from(value);
}

export function addDays(value: string, days: number) {
  if (!Number.isSafeInteger(days)) throw new RangeError('일수는 정수로 입력해 주세요.');
  const result = calendarDate(value).add({ days });
  return calendarDate(result.toString()).toString();
}

export function dateInterval(start: string, end: string, includeStart: boolean) {
  const from = calendarDate(start);
  const to = calendarDate(end);
  const difference = from.until(to).days;
  const days = Math.abs(difference) + Number(includeStart);
  const step = difference < 0 ? -1 : 1;
  let weekdays = Math.floor(days / 7) * 5;
  for (let i = 0; i < days % 7; i++) {
    const offset = (i + Number(!includeStart)) * step;
    if ((from.dayOfWeek - 1 + offset + 7) % 7 < 5) weekdays++;
  }
  return { difference, days, weekdays };
}
