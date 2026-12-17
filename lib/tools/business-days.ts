import { Temporal } from '@js-temporal/polyfill';

// 2026-12-17 확인. 월력요항 발표 시 해당 연도의 전체 날짜와 출처, 연간 휴일 수 테스트를 함께 추가한다.
const calendarSources = {
  2026: 'https://www.kasa.go.kr/prog/bbsArticle/BBSMSTR_000000000010/view.do?bbsId=BBSMSTR_000000000010&nttId=B000000001860Pe2zT3',
  2027: 'https://www.kasa.go.kr/prog/plcyBrf/brief/kor/sub01_01_04/view.do?plcyBrfNo=431',
};

const holidays: Record<string, string> = {
  '2026-01-01': '새해 첫날',
  '2026-02-16': '설 연휴',
  '2026-02-17': '설날',
  '2026-02-18': '설 연휴',
  '2026-03-01': '삼일절',
  '2026-03-02': '삼일절 대체공휴일',
  '2026-05-01': '노동절',
  '2026-05-05': '어린이날',
  '2026-05-24': '부처님오신날',
  '2026-05-25': '부처님오신날 대체공휴일',
  '2026-06-03': '전국동시지방선거일',
  '2026-06-06': '현충일',
  '2026-07-17': '제헌절',
  '2026-08-15': '광복절',
  '2026-08-17': '광복절 대체공휴일',
  '2026-09-24': '추석 연휴',
  '2026-09-25': '추석',
  '2026-09-26': '추석 연휴',
  '2026-10-03': '개천절',
  '2026-10-05': '개천절 대체공휴일',
  '2026-10-09': '한글날',
  '2026-12-25': '성탄절',
  '2027-01-01': '새해 첫날',
  '2027-02-06': '설 연휴',
  '2027-02-07': '설날',
  '2027-02-08': '설 연휴',
  '2027-02-09': '설 연휴 대체공휴일',
  '2027-03-01': '삼일절',
  '2027-05-01': '노동절',
  '2027-05-03': '노동절 대체공휴일',
  '2027-05-05': '어린이날',
  '2027-05-13': '부처님오신날',
  '2027-06-06': '현충일',
  '2027-07-17': '제헌절',
  '2027-07-19': '제헌절 대체공휴일',
  '2027-08-15': '광복절',
  '2027-08-16': '광복절 대체공휴일',
  '2027-09-14': '추석 연휴',
  '2027-09-15': '추석',
  '2027-09-16': '추석 연휴',
  '2027-10-03': '개천절',
  '2027-10-04': '개천절 대체공휴일',
  '2027-10-09': '한글날',
  '2027-10-11': '한글날 대체공휴일',
  '2027-12-25': '성탄절',
  '2027-12-27': '성탄절 대체공휴일',
};

type Options = {
  start: string;
  includeStart: boolean;
  closed: string[];
} & (
  | { mode: 'interval'; end: string }
  | { mode: 'shift'; offset: number }
  | { mode: 'range'; min: number; max: number }
);

export type BusinessDay = { date: string; reasons: string[]; counted: boolean };

// Dangi follows the Korean lunar calendar. Match ordinary months only (a leap month has a suffix).
function lunarHolidays(year: number) {
  const lunar = new Intl.DateTimeFormat('en-US-u-ca-dangi', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  });
  function find(month: number, day: number, from: number) {
    if (lunar.resolvedOptions().calendar === 'dangi') {
      const end = Date.UTC(year, from + 1, 1);
      for (let t = Date.UTC(year, from - 1, 1); t < end; t += 86_400_000) {
        const parts = lunar.formatToParts(t);
        if (
          parts.find((p) => p.type === 'month')?.value === String(month) &&
          parts.find((p) => p.type === 'day')?.value === String(day)
        ) {
          return Temporal.PlainDate.from(new Date(t).toISOString().slice(0, 10));
        }
      }
    }
    throw new RangeError(
      '이 브라우저에서 해당 기간의 한국 음력을 확인할 수 없어요. 최신 브라우저로 다시 시도해 주세요.',
    );
  }
  return { seollal: find(1, 1, 1), buddha: find(4, 8, 4), chuseok: find(8, 15, 9) };
}

function projectedHolidays(year: number) {
  const dates: Record<string, string> = {};
  const substitutes = new Set<string>();
  // 관공서의 공휴일에 관한 규정 제2조·제3조. 같은 날짜에 공휴일이 겹치면 한 번만 대체한다.
  function add(
    date: Temporal.PlainDate,
    name: string,
    rule: 'weekend' | 'sunday' | 'none' = 'weekend',
  ) {
    const key = date.toString();
    const previous = dates[key];
    dates[key] = previous ? previous + ' · ' + name : name;
    if (
      rule !== 'none' &&
      (date.dayOfWeek === 7 ||
        (date.dayOfWeek === 6 && rule === 'weekend') ||
        (date.dayOfWeek < 6 && previous))
    ) {
      substitutes.add(key);
    }
  }
  const solar = (month: number, day: number) => new Temporal.PlainDate(year, month, day);
  add(solar(1, 1), '새해 첫날', 'none');
  add(solar(3, 1), '삼일절');
  add(solar(5, 1), '노동절');
  add(solar(5, 5), '어린이날');
  add(solar(6, 6), '현충일', 'none');
  add(solar(7, 17), '제헌절');
  add(solar(8, 15), '광복절');
  add(solar(10, 3), '개천절');
  add(solar(10, 9), '한글날');
  add(solar(12, 25), '성탄절');
  const { seollal, buddha, chuseok } = lunarHolidays(year);
  add(buddha, '부처님오신날');
  for (const days of [-1, 0, 1]) {
    add(seollal.add({ days }), days ? '설 연휴' : '설날', 'sunday');
    add(chuseok.add({ days }), days ? '추석 연휴' : '추석', 'sunday');
  }
  for (const date of [...substitutes].sort()) {
    let next = Temporal.PlainDate.from(date).add({ days: 1 });
    while (next.dayOfWeek > 5 || dates[next.toString()]) next = next.add({ days: 1 });
    dates[next.toString()] = dates[date] + ' 대체공휴일';
  }

  // 공직선거법 제34조. 임기만료에 따른 정기 선거만 예상하며, 전후일이 공휴일이어도 한 주 미룬다.
  function election(end: Temporal.PlainDate, days: number, title: string) {
    const first = end.subtract({ days });
    let wednesday = first.add({ days: (10 - first.dayOfWeek) % 7 });
    if ([-1, 0, 1].some((days) => dates[wednesday.add({ days }).toString()])) {
      wednesday = wednesday.add({ days: 7 });
    }
    dates[wednesday.toString()] = title;
  }
  if ((year - 2028) % 4 === 0) election(solar(5, 29), 50, '국회의원선거일');
  if ((year - 2026) % 4 === 0) election(solar(6, 30), 30, '전국동시지방선거일');
  if ((year - 2025) % 5 === 0) election(solar(6, 3), 70, '대통령선거일');
  return dates;
}

export function businessDays(options: Options) {
  const first = Temporal.PlainDate.from(options.start);
  const end = options.mode === 'interval' ? Temporal.PlainDate.from(options.end) : undefined;
  if (end) {
    if (Temporal.PlainDate.compare(first, end) > 0) {
      throw new RangeError('종료일은 기준일과 같거나 그 이후여야 해요.');
    }
  }
  let min = 0;
  let max = 0;
  if (options.mode === 'shift') min = max = Math.abs(options.offset);
  if (options.mode === 'range') {
    min = options.min;
    max = options.max;
  }
  if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || min < 0 || max < 0) {
    throw new RangeError('영업일 수를 정수로 입력해 주세요. 예상 기간은 0 이상이어야 해요.');
  }
  if (min > max) throw new RangeError('최소 영업일이 최대 영업일보다 커요. 두 값을 확인해 주세요.');

  const step = options.mode === 'shift' && options.offset < 0 ? -1 : 1;
  const closed = new Set(options.closed);
  const days: BusinessDay[] = [];
  const firstVerifiedYear = Math.min(...Object.keys(calendarSources).map(Number));
  const projections = new Map<number, Record<string, string>>();
  let count = 0;
  let earliest = options.start;
  let current = first;
  while (true) {
    if (current.year < firstVerifiedYear || current.year > 9999) {
      throw new RangeError(
        '해당 기간에는 적용할 수 있는 한국 공휴일 자료가 없어요. 날짜를 조정해 주세요.',
      );
    }
    if (days.length >= 3660)
      throw new RangeError('한 번에 계산할 기간을 3,660일 이내로 줄여 주세요.');
    if (!Object.hasOwn(calendarSources, current.year) && !projections.has(current.year)) {
      projections.set(current.year, projectedHolidays(current.year));
    }
    const date = current.toString();
    const reasons: string[] = [];
    if (current.dayOfWeek === 6) reasons.push('토요일');
    if (current.dayOfWeek === 7) reasons.push('일요일');
    const holiday = projections.get(current.year)?.[date] ?? holidays[date];
    if (holiday) reasons.push(holiday);
    if (closed.has(date)) reasons.push('추가 휴무일');
    const counted =
      !reasons.length && (current !== first || options.includeStart) && (!!end || max > 0);
    days.push({ date, reasons, counted });
    if (counted) {
      count++;
      if (count === min) earliest = date;
    }
    if (end ? current.equals(end) : count === max) {
      if (step === -1) days.reverse();
      return { count, days, earliest, last: date, estimated: projections.size > 0 };
    }
    current = current.add({ days: step });
  }
}
