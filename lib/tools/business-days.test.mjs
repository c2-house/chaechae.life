import assert from 'node:assert/strict';
import { test } from 'node:test';
import { businessDays } from './business-days.ts';

const settings = { start: '2026-12-04', includeStart: false, closed: ['2026-12-07'] };

test('a three-to-five business day window skips weekends and custom days off', () => {
  const range = { ...settings, mode: 'range', min: 3, max: 5 };
  const excluded = businessDays(range);
  assert.equal(excluded.earliest, '2026-12-10');
  assert.equal(excluded.last, '2026-12-14');
  const included = businessDays({ ...range, includeStart: true });
  assert.equal(included.earliest, '2026-12-09');
  assert.equal(included.last, '2026-12-11');
  assert.equal(businessDays({ ...settings, mode: 'interval', end: '2026-12-14' }).count, 5);
  assert.throws(() => businessDays({ ...range, min: 6 }), /최소 영업일/);
});

test('Christmas, substitute holidays and year boundaries work in both directions', () => {
  const shift = (start, offset, includeStart = false) =>
    businessDays({ ...settings, mode: 'shift', start, includeStart, offset }).last;
  assert.equal(shift('2026-12-24', 1), '2026-12-28');
  assert.equal(shift('2026-12-28', -1), '2026-12-24');
  assert.equal(shift('2026-12-25', 0), '2026-12-25');
  assert.equal(shift('2026-12-25', 1, true), '2026-12-28');
  assert.equal(shift('2026-12-31', 1), '2027-01-04');
  assert.equal(shift('2027-05-04', -1), '2027-04-30');
  assert.equal(shift('2027-07-16', 1), '2027-07-20');
  assert.equal(shift('2027-12-31', 1), '2028-01-03');
  assert.equal(shift('2028-01-03', -1), '2027-12-31');
  assert.throws(() => shift('2026-01-01', -1), /공휴일 자료/);
});

test('projections cover Korean lunar holidays, elections and one substitute for overlapping holidays', () => {
  // 한국천문연구원 달력자료 https://astro.kasi.re.kr/kor/life/post/calendarData?search_year=2028
  const next = (start, closed = []) =>
    businessDays({ ...settings, start, mode: 'shift', offset: 1, closed });
  assert.equal(next('2027-12-30').estimated, false);
  assert.equal(next('2027-12-31').estimated, true);
  assert.equal(next('2028-01-25').last, '2028-01-31');
  assert.equal(next('2028-04-11').last, '2028-04-13');
  assert.equal(next('2028-04-28').last, '2028-05-03');
  const chuseok = next('2028-09-29');
  assert.equal(chuseok.last, '2028-10-06');
  assert.match(chuseok.days.find((day) => day.date === '2028-10-03').reasons[0], /개천절.*추석/);
  assert.equal(
    chuseok.days.filter((day) => day.reasons.some((label) => label.includes('대체공휴일'))).length,
    1,
  );
  assert.equal(next('2028-09-29', ['2028-10-05']).last, '2028-10-06');
  assert.equal(next('2030-03-26').last, '2030-03-28');
  assert.equal(next('2030-06-04').last, '2030-06-05');
  assert.equal(next('2030-06-11').last, '2030-06-13');
  assert.equal(next('2039-12-30').estimated, true);
  assert.throws(() => businessDays({ ...settings, mode: 'shift', offset: 99999999 }), /3,660일/);
});

test('five-day work calendars reflect the revised KASA annual holiday totals without double counting', () => {
  for (const [year, total] of [
    [2026, 120],
    [2027, 119],
  ]) {
    const computed = businessDays({
      mode: 'interval',
      start: year + '-01-01',
      end: year + '-12-31',
      includeStart: true,
      closed: [year + '-08-15'],
    });
    assert.equal(computed.days.length - computed.count, total);
    const overlap = computed.days.find((day) => day.date.endsWith('-08-15'));
    assert.equal(overlap.reasons.length, 3);
    assert.equal(overlap.counted, false);
  }
});
