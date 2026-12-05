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

export function numberedNames(start: number, end: number, suffix: string) {
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end))
    return { error: '시작 번호와 끝 번호를 정수로 입력해 주세요.' };

  const length = Math.abs(end - start) + 1;
  if (length > 500) return { error: '한 번에 번호 500개까지 추가할 수 있어요.' };

  const ending = suffix.trim().normalize('NFC');
  if (/[,，\r\n]/.test(ending)) return { error: '붙일 글자에서 쉼표와 줄바꿈을 빼 주세요.' };

  const step = start <= end ? 1 : -1;
  return { names: Array.from({ length }, (_, index) => `${start + index * step}${ending}`) };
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
