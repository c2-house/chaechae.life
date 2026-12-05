import { Temporal } from '@js-temporal/polyfill';

export const cities = {
  'Asia/Seoul': '서울',
  'Asia/Tokyo': '도쿄',
  'Asia/Shanghai': '상하이',
  'Asia/Singapore': '싱가포르',
  'Asia/Bangkok': '방콕',
  'Asia/Kolkata': '뉴델리',
  'Asia/Dubai': '두바이',
  'Europe/London': '런던',
  'Europe/Paris': '파리',
  'Europe/Berlin': '베를린',
  'America/New_York': '뉴욕',
  'America/Chicago': '시카고',
  'America/Los_Angeles': '로스앤젤레스',
  'Pacific/Honolulu': '호놀룰루',
  'Australia/Sydney': '시드니',
  'Pacific/Auckland': '오클랜드',
} as const;

export type City = keyof typeof cities;
export const cityOptions = Object.entries(cities) as [City, string][];

export function resolveLocalTime(date: string, time: string, city: City) {
  const local = Temporal.PlainDateTime.from(`${date}T${time}`);
  const earlier = local.toZonedDateTime(city, { disambiguation: 'earlier' });
  const later = local.toZonedDateTime(city, { disambiguation: 'later' });

  if (!earlier.toPlainDateTime().equals(local) || !later.toPlainDateTime().equals(local)) {
    return { type: 'skipped' } as const;
  }

  if (!earlier.equals(later)) return { type: 'repeated', earlier, later } as const;
  return { type: 'unique', value: earlier } as const;
}

export function currentCityTime(city: City) {
  const now = Temporal.Now.zonedDateTimeISO(city);
  return {
    date: now.toPlainDate().toString(),
    time: now.toPlainTime().toString({ smallestUnit: 'minute' }),
  };
}

export function cityTime(origin: Temporal.ZonedDateTime, city: City) {
  const value = origin.withTimeZone(city);
  const days = origin.toPlainDate().until(value.toPlainDate()).days;
  const date = new Intl.DateTimeFormat('ko-KR', {
    timeZone: city,
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
  }).format(value.epochMilliseconds);

  return {
    city,
    date,
    time: value.toPlainTime().toString({ smallestUnit: 'minute' }),
    offset: `UTC${value.offset}`,
    offsetDifferenceSeconds: (value.offsetNanoseconds - origin.offsetNanoseconds) / 1_000_000_000,
    dateChange: days === -1 ? '전날' : days === 1 ? '다음 날' : '',
  };
}

export function describeTimeDifference(seconds: number, basis: City) {
  if (seconds === 0) return '시차 없음';

  const absolute = Math.abs(seconds);
  const hours = Math.floor(absolute / 3600);
  const minutes = Math.floor((absolute % 3600) / 60);
  const remainder = absolute % 60;
  const duration = [
    hours && `${hours}시간`,
    minutes && `${minutes}분`,
    remainder && `${remainder}초`,
  ]
    .filter(Boolean)
    .join(' ');
  return `${cities[basis]}보다 ${duration} ${seconds > 0 ? '빠름' : '느림'}`;
}
