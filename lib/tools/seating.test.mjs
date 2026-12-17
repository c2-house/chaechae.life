import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shuffled } from './random.ts';
import {
  addStudent,
  changeSeats,
  drawSeats,
  initialPlan,
  layoutDesks,
  parseRoster,
} from './seating.ts';

function classroom(groups = []) {
  return {
    ...initialPlan(groups),
    rows: 2,
    columns: 3,
    desks: layoutDesks(6, groups),
  };
}

test('seats preserve blocked desks, pinned students, front rows and horizontal exclusions', () => {
  const plan = classroom();
  plan.roster = '민수,지우,하늘,수아,준호';
  plan.desks[4].blocked = true;
  plan.desks[0].fixed = '민수';
  plan.front = ['지우'];
  plan.separate = [['지우', '하늘']];
  for (let pass = 0; pass < 20; pass++) {
    const seats = drawSeats(plan, shuffled);
    assert.equal(seats[4], null);
    assert.equal(seats[0], '민수');
    assert.deepEqual(seats.filter(Boolean).sort(), plan.roster.split(',').sort());
    const jiwoo = seats.indexOf('지우');
    const haneul = seats.indexOf('하늘');
    assert.ok(jiwoo < 3);
    assert.ok(haneul >= 3 || Math.abs(jiwoo - haneul) !== 1);
  }
  const previous = drawSeats(plan, shuffled);
  const blocked = { ...plan, desks: plan.desks.with(1, { blocked: true }) };
  assert.throws(() => drawSeats(blocked, shuffled), /1석 부족/);
  assert.equal(previous.filter(Boolean).length, 5);
});

test('rosters flag duplicates and distinguish impossible constraints from exhausted search', () => {
  const plan = classroom();
  plan.roster = '지우1, 지우2，하늘\n지우1';
  assert.deepEqual(parseRoster(plan.roster).duplicates, ['지우1']);
  assert.throws(() => drawSeats(plan, shuffled), /중복/);
  plan.roster = '지우1,지우2';
  plan.desks[0].fixed = '지우1';
  plan.desks[1].fixed = '지우2';
  plan.separate = [['지우1', '지우2']];
  assert.throws(() => drawSeats(plan, shuffled), /충돌/);
  plan.separate = [];
  assert.throws(() => drawSeats(plan, shuffled, new Map(), 1), /탐색 한도/);
});

test('group seats restrict swaps, preserve locks on redraw and place a late student in the right zone', () => {
  const plan = classroom([
    ['A', 'B'],
    ['C', 'D'],
  ]);
  const original = drawSeats(plan, shuffled);
  const first = original.indexOf('A');
  const second = original.indexOf('B');
  const other = original.indexOf('C');
  const result = { plan, seats: original, locked: [] };
  assert.throws(() => changeSeats(result, [first, other], true, shuffled), /충돌/);
  const swapped = changeSeats(result, [first, second], true, shuffled);
  assert.equal(swapped[first], 'B');
  assert.equal(swapped[second], 'A');
  const locked = { ...result, locked: [first] };
  assert.throws(() => changeSeats(locked, [first, second], true, shuffled), /잠금/);
  const partial = changeSeats(locked, [other, original.indexOf('D')], false, shuffled);
  assert.equal(partial[first], 'A');
  assert.equal(partial[second], 'B');
  const withLate = addStudent(locked, 'E', 2, shuffled);
  assert.equal(plan.desks[withLate.seats.indexOf('E')].zone, 2);
  assert.deepEqual(withLate.plan.groups[1], ['C', 'D', 'E']);
  original.forEach((name, i) => {
    if (name) assert.equal(withLate.seats[i], name);
  });
  assert.throws(() => addStudent(withLate, 'F', 2, shuffled), /2조 구역에 1석/);
  assert.throws(() => addStudent(withLate, 'E', 1, shuffled), /이미/);
  assert.deepEqual(plan.groups[1], ['C', 'D']);
});

test('two seats across a row boundary can be neighbors in storage but not in the classroom', () => {
  const plan = classroom();
  plan.roster = '가,나';
  plan.desks[2].fixed = '가';
  plan.desks[3].fixed = '나';
  plan.separate = [['가', '나']];
  assert.deepEqual(drawSeats(plan, shuffled), [null, null, '가', '나', null, null]);
});

test('front-row shortages are reported before search, including reserved desks and zones', () => {
  const front = Array.from({ length: 9 }, (_, index) => `학생${index + 1}`);
  const wide = {
    ...classroom(),
    columns: 8,
    desks: layoutDesks(16, []),
    roster: front.join(','),
    front,
  };
  assert.throws(() => drawSeats(wide, shuffled, new Map(), 0), /앞줄에 1석이 부족/);

  const plan = classroom([
    ['A', 'B', 'C'],
    ['D', 'E'],
  ]);
  plan.front = ['A', 'B'];
  plan.desks[2].zone = 2;
  plan.desks[3].zone = 1;
  plan.desks[0].fixed = 'C';
  assert.throws(() => drawSeats(plan, shuffled), /1조 구역의 앞줄에 1석이 부족/);
  plan.desks[0].fixed = 'A';
  assert.equal(drawSeats(plan, shuffled)[1], 'B');
  assert.throws(
    () => drawSeats(plan, shuffled, new Map([[1, 'C']])),
    /1조 구역의 앞줄에 1석이 부족/,
  );
  const smaller = { ...classroom(), roster: 'A,B', front: ['A', 'B'] };
  smaller.desks[0].blocked = true;
  assert.throws(() => drawSeats(smaller, shuffled, new Map([[1, null]])), /앞줄에 1석이 부족/);
});

test('partial redraws leave every unselected desk intact and rejected swaps preserve the result', () => {
  const plan = { ...classroom(), roster: 'A,B,C,D', front: ['A', 'B'] };
  const seats = ['A', 'B', null, 'C', 'D', null];
  const result = { plan, seats: [...seats], locked: [4] };
  const selected = [0, 2, 3];
  for (let trial = 0; trial < 20; trial++) {
    const next = changeSeats(result, selected, false, shuffled);
    assert.ok(next.indexOf('A') < 3);
    for (const i of [1, 4, 5]) assert.equal(next[i], seats[i]);
    assert.deepEqual(next.filter(Boolean).sort(), ['A', 'B', 'C', 'D']);
  }
  assert.throws(() => changeSeats(result, [0, 3], true, shuffled), /앞줄 조건과 충돌/);
  assert.deepEqual(result.seats, seats);
});
