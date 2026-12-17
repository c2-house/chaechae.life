export const maxSide = 12;
export type Desk = { blocked?: boolean; fixed?: string; zone?: number };
export type SeatingPlan = {
  rows: number;
  columns: number;
  roster: string;
  groups: string[][];
  desks: Desk[];
  front: string[];
  separate: [string, string][];
};
export type Seat = string | null;
export type SeatingResult = { plan: SeatingPlan; seats: Seat[]; locked: number[] };
type Shuffle = <T>(items: readonly T[]) => T[];

export function parseRoster(text: string) {
  const names = text
    .split(/[,，\r\n]+/)
    .map((name) => name.trim().normalize('NFC'))
    .filter(Boolean);
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const name of names) {
    if (seen.has(name)) duplicates.add(name);
    seen.add(name);
  }
  return { names: [...seen], duplicates: [...duplicates] };
}

export function layoutDesks(size: number, groups: string[][]) {
  if (!groups.length) return Array.from({ length: size }, (): Desk => ({}));
  const spare = Math.max(0, size - groups.flat().length);
  return groups
    .flatMap((group, index) => {
      const extra = Math.floor(spare / groups.length) + Number(index < spare % groups.length);
      return Array.from({ length: group.length + extra }, (): Desk => ({ zone: index + 1 }));
    })
    .slice(0, size);
}

export function initialPlan(groups: string[][] = []): SeatingPlan {
  const students = groups.flat();
  const columns = Math.min(maxSide, Math.max(5, Math.ceil(students.length / maxSide)));
  const rows = Math.min(maxSide, Math.max(4, Math.ceil(students.length / columns)));
  return {
    rows,
    columns,
    groups,
    roster: students.join('\n'),
    desks: layoutDesks(rows * columns, groups),
    front: [],
    separate: [],
  };
}

function validate(plan: SeatingPlan, frozen: Map<number, Seat>) {
  const { names, duplicates } = parseRoster(plan.roster);
  if (!names.length) throw new Error('자리 배치할 이름을 입력해 주세요.');
  if (duplicates.length)
    throw new Error(
      `중복된 이름이 있어요. ${duplicates.join(', ')} 뒤에 번호를 붙여 구별해 주세요.`,
    );
  const members = new Set(names);
  const assigned = new Set<string>();
  for (const desk of plan.desks) {
    if (!desk.fixed) continue;
    if (!members.has(desk.fixed))
      throw new Error(`${desk.fixed}의 고정 자리를 해제하거나 명단에 이름을 넣어 주세요.`);
    if (assigned.has(desk.fixed))
      throw new Error(`${desk.fixed}의 고정 자리가 두 곳이에요. 한 곳만 지정해 주세요.`);
    assigned.add(desk.fixed);
  }
  for (const name of [...plan.front, ...plan.separate.flat()]) {
    if (!members.has(name))
      throw new Error(`${name}의 자리 조건을 지우거나 명단에 이름을 넣어 주세요.`);
  }
  const available = plan.desks.filter((desk, i) => !desk.blocked && frozen.get(i) !== null);
  const zones = new Map<string, number>();
  plan.groups.forEach((group, index) => {
    const capacity = available.filter((desk) => desk.zone === index + 1).length;
    if (capacity < group.length)
      throw new Error(`${index + 1}조 구역에 ${group.length - capacity}석이 부족해요.`);
    for (const name of group) zones.set(name, index + 1);
  });
  if (names.length > available.length) {
    throw new Error(`사용 가능한 자리가 ${names.length - available.length}석 부족해요.`);
  }
  return { names, zones };
}

export function drawSeats(
  plan: SeatingPlan,
  shuffle: Shuffle,
  frozen = new Map<number, Seat>(),
  limit = 20_000,
): Seat[] {
  const { names, zones } = validate(plan, frozen);
  const { desks, columns } = plan;
  const front = new Set(plan.front);
  const separated = new Map<string, Set<string>>();
  for (const [a, b] of plan.separate) {
    if (!separated.has(a)) separated.set(a, new Set());
    if (!separated.has(b)) separated.set(b, new Set());
    separated.get(a)?.add(b);
    separated.get(b)?.add(a);
  }
  const seats: Seat[] = desks.map(() => null);
  const pinned = new Map<string, number>();
  for (const [i, name] of frozen) {
    if (name && (!names.includes(name) || pinned.has(name))) {
      throw new Error('잠근 자리와 명단을 확인해 주세요.');
    }
    if (name) pinned.set(name, i);
  }
  for (const [i, desk] of desks.entries()) {
    if (!desk.fixed) continue;
    if (
      (frozen.has(i) && frozen.get(i) !== desk.fixed) ||
      (pinned.has(desk.fixed) && pinned.get(desk.fixed) !== i)
    ) {
      throw new Error(`${desk.fixed}의 고정 자리를 바꿀 수 없어요.`);
    }
    pinned.set(desk.fixed, i);
  }

  const frontNeeded = new Map<number | undefined, number>();
  for (const name of front) {
    const seat = pinned.get(name);
    if (seat !== undefined) {
      if (seat >= columns) throw new Error(`${name}의 지정 좌석이 앞줄 조건과 충돌해요.`);
      continue;
    }
    const zone = zones.get(name);
    frontNeeded.set(zone, (frontNeeded.get(zone) ?? 0) + 1);
  }
  for (const [zone, needed] of frontNeeded) {
    const capacity = desks
      .slice(0, columns)
      .filter(
        (desk, i) => desk.zone === zone && !desk.blocked && !desk.fixed && !frozen.has(i),
      ).length;
    if (needed > capacity) {
      const scope = zone ? `${zone}조 구역의 ` : '';
      throw new Error(
        `${scope}앞줄에 ${
          needed - capacity
        }석이 부족해요. 앞줄 지정이나 책상 설정을 확인해 주세요.`,
      );
    }
  }

  // 먼저 구역과 고정 조건으로 후보를 좁힌 뒤, 선택지가 적은 사람부터 배정한다.
  const indices = desks.map((_, index) => index);
  const students = shuffle(names).map((name) => {
    const options = indices.filter((index) => {
      const desk = desks[index];
      if (desk.blocked || (front.has(name) && index >= columns)) return false;
      if (desk.zone !== zones.get(name)) return false;
      if (pinned.has(name)) return index === pinned.get(name);
      return !desk.fixed && !frozen.has(index);
    });
    return { name, options: shuffle(options), avoid: separated.get(name) };
  });
  students.sort(
    (a, b) => a.options.length - b.options.length || (b.avoid?.size ?? 0) - (a.avoid?.size ?? 0),
  );

  let visits = 0;
  function search(next: number): boolean {
    if (next === students.length) return true;
    const { name, options, avoid } = students[next];
    for (const i of options) {
      if (seats[i] !== null) continue;
      if (++visits > limit)
        throw new Error('탐색 한도에 도달했어요. 다시 뽑거나 자리 조건을 줄여 주세요.');
      if (
        avoid &&
        ((i % columns > 0 && avoid.has(seats[i - 1] ?? '')) ||
          (i % columns < columns - 1 && avoid.has(seats[i + 1] ?? '')))
      )
        continue;
      seats[i] = name;
      if (search(next + 1)) return true;
      seats[i] = null;
    }
    return false;
  }
  if (!search(0))
    throw new Error(
      '자리 조건이 서로 충돌해요. 고정 자리와 앞줄, 구역, 좌우 인접 조건을 확인해 주세요.',
    );
  return seats;
}

export function changeSeats(
  result: SeatingResult,
  selected: number[],
  swap: boolean,
  shuffle: Shuffle,
) {
  if (swap ? selected.length !== 2 : selected.length < 2) {
    throw new Error(
      swap ? '교환할 자리 두 곳을 선택해 주세요.' : '다시 뽑을 자리를 두 곳 이상 선택해 주세요.',
    );
  }
  if (
    selected.some(
      (i) =>
        result.locked.includes(i) || result.plan.desks[i].fixed || result.plan.desks[i].blocked,
    )
  ) {
    throw new Error('잠금·고정·사용 불가 자리는 움직일 수 없어요.');
  }
  const frozen = new Map(result.seats.entries());
  if (swap) {
    const [first, second] = selected;
    frozen.set(first, result.seats[second]);
    frozen.set(second, result.seats[first]);
  } else {
    for (const i of selected) frozen.delete(i);
  }
  return drawSeats(result.plan, shuffle, frozen);
}

export function addStudent(result: SeatingResult, value: string, group: number, shuffle: Shuffle) {
  const { plan, locked, seats } = result;
  const { names, duplicates } = parseRoster(value);
  if (names.length !== 1 || duplicates.length)
    throw new Error('늦게 온 학생은 한 명씩 입력해 주세요.');
  const name = names[0];
  if (seats.includes(name))
    throw new Error('이미 자리가 있는 이름이에요. 동명이인은 이름 뒤에 번호를 붙여 주세요.');
  if (plan.groups.length && !plan.groups[group - 1]) throw new Error('추가할 조를 골라 주세요.');
  const updated = {
    ...plan,
    groups: plan.groups.map((members, i) => (i + 1 === group ? [...members, name] : members)),
    roster: plan.roster + '\n' + name,
  };
  const frozen = new Map(seats.entries());
  for (const [i, occupant] of seats.entries()) {
    if (!occupant && !locked.includes(i)) frozen.delete(i);
  }
  return { plan: updated, seats: drawSeats(updated, shuffle, frozen), locked };
}
