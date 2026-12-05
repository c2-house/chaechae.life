import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  assignLateNames,
  battleDuration,
  makeGroups,
  parseNames,
  planDrawBattle,
  robotHealth,
  shuffled,
} from './random.ts';
import { formatDuration, sumDurations } from './durations.ts';
import { cityTime, describeTimeDifference, resolveLocalTime } from './time-zones.ts';

test('a roster ignores blank lines and duplicate names', () => {
  const names = parseNames(' 가람\r\n라온\n\n가람\n마루 ');
  assert.deepEqual(names, ['가람', '라온', '마루']);
  assert.deepEqual(shuffled(names).sort(), [...names].sort());
});

test('a roster accepts comma-separated names and mixed line breaks', () => {
  assert.deepEqual(parseNames('가람, 라온, 마루, 나래'), ['가람', '라온', '마루', '나래']);
  assert.deepEqual(parseNames('가람, 라온\r\n, 마루，나래,,\n가람'), [
    '가람',
    '라온',
    '마루',
    '나래',
  ]);
});

test('arena hits remove one health and leave exactly the requested survivors', () => {
  const entrants = Array.from({ length: 120 }, (_, index) => ({
    number: index + 1,
    name: `Entrant ${index + 1}`,
  }));

  for (const count of [1, 2, 56, 120]) {
    const battle = planDrawBattle(entrants, count);
    const health = new Map(entrants.map(({ number }) => [number, robotHealth]));
    let previousTime = 0;

    for (const strike of battle.strikes) {
      assert.ok(strike.at >= previousTime && strike.at < battleDuration);
      assert.equal(strike.health, health.get(strike.target) - 1);
      health.set(strike.target, strike.health);
      previousTime = strike.at;
    }

    const active = new Set([...health].filter(([, value]) => value > 0).map(([number]) => number));
    assert.equal(battle.winners.length, count);
    assert.deepEqual(new Set(battle.winners.map(({ number }) => number)), active);
  }
});

test('groups are balanced, and late arrivals leave original assignments in place', () => {
  const names = ['A', 'B', 'C', 'D', 'E'];
  const byCount = makeGroups(names, 'count', 2);
  const byCapacity = makeGroups(names, 'capacity', 2);
  assert.deepEqual(
    byCount.map((group) => group.length),
    [3, 2],
  );
  assert.deepEqual(
    byCapacity.map((group) => group.length),
    [2, 2, 1],
  );

  const updated = assignLateNames(byCapacity, ['F', 'G'], 2);
  assert.deepEqual(
    updated.map((group) => group.length),
    [2, 2, 2, 1],
  );
  assert.deepEqual(updated.flat().sort(), [...names, 'F', 'G']);
  assert.deepEqual(
    updated.slice(0, 3).map((group, index) => group.slice(0, byCapacity[index].length)),
    byCapacity,
  );
  assert.deepEqual(
    assignLateNames(byCount, ['F'], Infinity).map((group) => group.length),
    [3, 3],
  );
});

test('duration sums retain seconds and locate invalid entries by original line number', () => {
  const result = sumDurations('1:30\n\n45분\n1.5시간\n0:05:30');
  assert.deepEqual(result, { count: 4, total: 13_830, invalid: [] });
  assert.equal(formatDuration(result.total), '3시간 50분 30초');
  assert.deepEqual(sumDurations('12분\n\n0:75\n9007199254740991시간').invalid, [
    { line: 3, value: '0:75' },
    { line: 4, value: '9007199254740991시간' },
  ]);
});

test('DST gaps and repeated local times are distinguished', () => {
  assert.equal(resolveLocalTime('2026-03-08', '02:30', 'America/New_York').type, 'skipped');
  const repeated = resolveLocalTime('2026-11-01', '01:30', 'America/New_York');
  assert.equal(repeated.type, 'repeated');
  assert.equal(repeated.earlier.offset, '-04:00');
  assert.equal(repeated.later.offset, '-05:00');
  assert.equal(cityTime(repeated.earlier, 'Asia/Seoul').time, '14:30');
  assert.equal(cityTime(repeated.later, 'Asia/Seoul').time, '15:30');
});

test('converted times indicate the previous or next calendar day', () => {
  const seoul = resolveLocalTime('2026-12-05', '09:00', 'Asia/Seoul');
  assert.equal(seoul.type, 'unique');
  assert.equal(cityTime(seoul.value, 'America/New_York').time, '19:00');
  assert.equal(cityTime(seoul.value, 'America/New_York').dateChange, '전날');
  const ny = resolveLocalTime('2026-12-04', '19:00', 'America/New_York');
  assert.equal(cityTime(ny.value, 'Asia/Seoul').dateChange, '다음 날');
});

test('city comparisons use the signed offset at the selected instant, including partial hours', () => {
  function difference(origin, city, basis) {
    return describeTimeDifference(cityTime(origin, city).offsetDifferenceSeconds, basis);
  }
  const winter = resolveLocalTime('2024-01-08', '09:00', 'Asia/Seoul').value;
  const summer = resolveLocalTime('2024-07-08', '09:00', 'Asia/Seoul').value;
  assert.equal(difference(winter, 'America/New_York', 'Asia/Seoul'), '서울보다 14시간 느림');
  assert.equal(difference(summer, 'America/New_York', 'Asia/Seoul'), '서울보다 13시간 느림');
  assert.equal(difference(winter, 'Asia/Kolkata', 'Asia/Seoul'), '서울보다 3시간 30분 느림');
  assert.equal(difference(winter, 'Asia/Tokyo', 'Asia/Seoul'), '시차 없음');
  const repeated = resolveLocalTime('2024-11-03', '01:30', 'America/New_York');
  assert.equal(
    difference(repeated.earlier, 'Asia/Seoul', 'America/New_York'),
    '뉴욕보다 13시간 빠름',
  );
  assert.equal(
    difference(repeated.later, 'Asia/Seoul', 'America/New_York'),
    '뉴욕보다 14시간 빠름',
  );
});
