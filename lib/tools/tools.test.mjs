import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assignLateNames, makeGroups, numberedNames, parseNames, shuffled } from './random.ts';
import { drawMascotOf } from './draw-mascots.ts';
import {
  advanceRobotBattle,
  createRobotBattle,
  fieldWidth,
  getBattleResult,
  ringClearance,
  robotHealth,
} from './robot-battle.ts';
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

test('number ranges are inclusive, with an optional suffix', () => {
  const generated = numberedNames(1, 30, ' 조 ');
  assert.equal(generated.names.length, 30);
  assert.equal(generated.names[0], '1조');
  assert.equal(generated.names.at(-1), '30조');
  assert.deepEqual(numberedNames(2, -1, '').names, ['2', '1', '0', '-1']);
  assert.deepEqual(numberedNames(4, 4, '').names, ['4']);
  assert.ok(numberedNames(1.5, 8, '').error);
  assert.ok(numberedNames(1, 501, '').error);
  assert.ok(numberedNames(1, 2, '조,팀').error);
});

const entrants = (size) =>
  Array.from({ length: size }, (_, index) => ({
    number: index + 1,
    name: `Entrant ${index + 1}`,
  }));
const step = 1000 / 60;

test('the first eight draw entrants have distinct robots before the cast repeats', () => {
  const first = entrants(8).map(({ number }) => drawMascotOf(number));
  assert.equal(new Set(first).size, 8);
  assert.deepEqual(first.slice(0, 2), ['eko', 'mingke']);
  assert.deepEqual(
    entrants(16)
      .slice(8)
      .map(({ number }) => drawMascotOf(number)),
    first,
  );
});

test('the seed changes spawn coordinates, and robots start apart inside the ring', () => {
  for (const size of [1, 8]) {
    const roster = entrants(size);
    const positions = (seed) =>
      createRobotBattle({ entrants: roster, winnerCount: 1, seed }).robots;
    const layouts = new Set();

    for (const seed of [0, 1, 2, 3, 4, 5]) {
      const robots = positions(seed);
      const coordinates = robots.map(({ x, y }) => `${x},${y}`).sort();
      layouts.add(coordinates.join('|'));
      for (const [index, robot] of robots.entries()) {
        assert.ok(ringClearance(robot.x, robot.y) > 0.1);
        for (const other of robots.slice(index + 1))
          assert.ok(Math.hypot(robot.x - other.x, robot.y - other.y) > 0.17);
      }
    }

    assert.equal(layouts.size, 6);
    assert.deepEqual(positions(3), positions(3));
  }
});

test('battle stops when the requested number survives and varies in duration', () => {
  const times = new Set();
  for (const [size, winnerCount] of [
    [1, 1],
    [2, 2],
    [5, 1],
    [5, 2],
    [5, 5],
    [120, 2],
    [120, 56],
  ]) {
    for (const seed of [0, 3, 5]) {
      const battle = createRobotBattle({ entrants: entrants(size), winnerCount, seed });
      while (battle.finishedAt === undefined && battle.time < 60_000) {
        advanceRobotBattle(battle, step);
      }
      assert.equal(battle.finishedAt, battle.time);
      assert.equal(battle.alive, winnerCount);
      assert.equal(battle.robots.filter(({ health }) => health > 0).length, winnerCount);
      if (winnerCount > 1) assert.equal(battle.duel, undefined);
      if (size === 5 && winnerCount === 1) times.add(battle.finishedAt);
      advanceRobotBattle(battle, step);
      assert.equal(battle.finishedAt, battle.time);
    }
  }
  assert.ok(times.size > 1);
});

test('presentation order ranks all thirty entrants in reverse elimination order', () => {
  const roster = entrants(30);
  const battle = createRobotBattle({ entrants: roster, winnerCount: 1, seed: 12 });
  while (battle.finishedAt === undefined && battle.time < 60_000) advanceRobotBattle(battle, step);

  const { winners, order } = getBattleResult(battle);
  assert.equal(winners.length, 1);
  assert.equal(order.length, roster.length);
  assert.deepEqual(
    new Set(order.map(({ number }) => number)),
    new Set(roster.map(({ number }) => number)),
  );
  assert.deepEqual(order[0], winners[0]);
  assert.deepEqual(
    order.slice(1).map(({ number }) => number),
    battle.eliminations.map(({ number }) => number).reverse(),
  );
});

test('one hit leaves health, and a damaged robot can be pushed across the ring boundary', () => {
  const battle = createRobotBattle({ entrants: entrants(3), winnerCount: 2, seed: 0 });
  while (battle.lastHit === 0 && battle.time < 8000) advanceRobotBattle(battle, step);
  assert.deepEqual(battle.robots.map(({ health }) => health).sort(), [
    robotHealth - 1,
    robotHealth,
    robotHealth,
  ]);
  assert.equal(battle.alive, 3);

  const robot = battle.robots.find(({ health }) => health < robotHealth);
  Object.assign(robot, {
    x: fieldWidth * 0.916,
    y: 0.51,
    health: 1,
    vx: 1,
    vy: 0,
    proneUntil: battle.time + 350,
  });
  while (battle.finishedAt === undefined && robot.proneUntil > battle.time) {
    advanceRobotBattle(battle, step);
  }
  assert.equal(robot.eliminated?.reason, 'ring-out');
  assert.equal(battle.alive, 2);
});

test('the final duel starts in striking distance and settles with one random survivor', () => {
  const survivorNumbers = new Set();
  for (const [size, seed] of [
    [2, 0],
    [2, 1],
    [2, 2],
    [2, 3],
    [5, 1],
  ]) {
    const battle = createRobotBattle({ entrants: entrants(size), winnerCount: 1, seed });
    advanceRobotBattle(battle, step);
    assert.equal(battle.duel, undefined);
    while (!battle.duel && battle.finishedAt === undefined && battle.time < 30_000) {
      advanceRobotBattle(battle, step);
    }
    assert.ok(battle.duel);
    assert.equal(battle.alive, 2);
    const {
      fighters: [left, right],
      startedAt,
      decidesAt,
    } = battle.duel;
    assert.ok(Math.hypot(left.x - right.x, left.y - right.y) <= 0.13);
    assert.ok(decidesAt > startedAt + 2000);
    const health = [left.health, right.health];
    while (battle.time + step < decidesAt) advanceRobotBattle(battle, step);
    assert.deepEqual([left.health, right.health], health);
    assert.equal(battle.finishedAt, undefined);

    advanceRobotBattle(battle, step);
    assert.equal(battle.alive, 1);
    assert.equal(battle.finishedAt, battle.time);
    if (size === 2) survivorNumbers.add(left.health ? left.number : right.number);
  }
  assert.deepEqual([...survivorNumbers].sort(), [1, 2]);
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
