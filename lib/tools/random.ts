export type GroupMode = 'count' | 'capacity';

export function parseNames(text: string) {
  return Array.from(
    new Set(
      text
        .split(/[,，\r\n]+/)
        .map((name) => name.trim().normalize('NFC'))
        .filter(Boolean),
    ),
  );
}

const randomValue = new Uint32Array(1);

function randomBelow(bound: number) {
  const range = 2 ** 32;
  const cutoff = range - (range % bound);
  do {
    crypto.getRandomValues(randomValue);
  } while (randomValue[0] >= cutoff);
  return randomValue[0] % bound;
}

export function shuffled<T>(values: readonly T[]) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const replacement = randomBelow(index + 1);
    [result[index], result[replacement]] = [result[replacement], result[index]];
  }
  return result;
}

export function makeGroups(names: string[], mode: GroupMode, amount: number) {
  const count = mode === 'count' ? amount : Math.ceil(names.length / amount);
  const groups: string[][] = Array.from({ length: count }, () => []);

  shuffled(names).forEach((name, index) => groups[index % count].push(name));
  return groups;
}

export function assignLateNames(groups: string[][], names: string[], capacity: number) {
  const assigned = groups.map((group) => [...group]);

  for (const name of shuffled(names)) {
    const smallestSize = assigned.reduce((size, group) => Math.min(size, group.length), capacity);
    const smallest = assigned.filter((group) => group.length === smallestSize);
    if (smallestSize >= capacity) assigned.push([name]);
    else smallest[randomBelow(smallest.length)].push(name);
  }

  return assigned;
}

export type Entrant = { number: number; name: string };

export const battleDuration = 15_000;
export const robotHealth = 3;

export type Strike = { at: number; target: number; health: number };

export type DrawBattle = {
  entrants: Entrant[];
  strikes: Strike[];
  winners: Entrant[];
};

export function planDrawBattle(entrants: Entrant[], winnerCount: number): DrawBattle {
  if (!Number.isInteger(winnerCount) || winnerCount < 1 || winnerCount > entrants.length) {
    throw new RangeError('Invalid winner count');
  }

  const order = shuffled(entrants);
  const eliminationCount = order.length - winnerCount;
  const winners = order.slice(eliminationCount);
  if (entrants.length === 1) return { entrants, strikes: [], winners };

  const strikes: Strike[] = [];
  const lastHit = battleDuration - 950;
  const firstElimination = 6600;
  for (const [index, { number }] of order.slice(0, eliminationCount).entries()) {
    const final =
      eliminationCount === 1
        ? lastHit
        : Math.round(
            firstElimination + ((lastHit - firstElimination) * index) / (eliminationCount - 1),
          );
    const first = 1300 + randomBelow(Math.round(final * 0.26));
    const second = Math.round(first + (final - first) * (0.48 + randomBelow(24) / 100));
    strikes.push(
      { at: first, target: number, health: 2 },
      { at: second, target: number, health: 1 },
      { at: final, target: number, health: 0 },
    );
  }

  for (const { number } of winners) {
    strikes.push({ at: 1700 + randomBelow(4700), target: number, health: 2 });
    if (randomBelow(4) !== 0)
      strikes.push({ at: 7800 + randomBelow(5400), target: number, health: 1 });
  }

  return { entrants, strikes: strikes.sort((a, b) => a.at - b.at), winners };
}
