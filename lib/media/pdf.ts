export type PdfSource = { id: number; file: File; count: number; range: string };
export type PdfPage = { source: number; number: number };
export type PdfPlan = { name: string; pages: PdfPage[]; student?: string };
export type PdfOutput = { name: string; blob: Blob };

export const maxPdfFiles = 40;
export const maxPdfPages = 500;
export const maxPdfMiB = 64;

export function parsePages(range: string, count: number) {
  if (!range.trim()) throw new Error('저장할 쪽 번호를 입력하세요.');
  const numbers = new Set<number>();
  for (const token of range.split(',')) {
    const match = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(token.trim());
    if (!match) throw new Error('쪽 번호는 3-5,12처럼 쉼표와 하이픈으로 구분하세요.');
    const from = Number(match[1]);
    const to = Number(match[2] ?? from);
    if (from < 1 || from > count || to < 1 || to > count)
      throw new Error(`1~${count}쪽 사이의 번호를 입력하세요.`);
    if (from > to)
      throw new Error('쪽 범위는 작은 번호부터 입력하세요. 순서를 바꾸려면 3,2,1처럼 적으세요.');
    for (let number = from; number <= to; number++) {
      if (numbers.has(number)) throw new Error(`${number}쪽이 중복돼요. 한 번만 지정하세요.`);
      numbers.add(number);
    }
  }
  return Array.from(numbers);
}

export function describePages(pages: PdfPage[]) {
  const parts: string[] = [];
  for (let i = 0; i < pages.length; i++) {
    const first = pages[i].number;
    while (pages[i + 1]?.number === pages[i].number + 1) i++;
    const last = pages[i].number;
    parts.push(first === last ? String(first) : `${first}-${last}`);
  }
  return parts.join(',');
}

export function moveItem<T>(items: T[], index: number, to: number) {
  const moved = items.slice();
  const [item] = moved.splice(index, 1);
  moved.splice(to, 0, item);
  return moved;
}

function studentNumbers(roster: string) {
  return roster
    .split(/\r\n?|\n/)
    .map((line) => line.trim().normalize('NFC'))
    .filter(Boolean);
}

function duplicates(numbers: string[]) {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const number of numbers) {
    if (seen.has(number)) repeated.add(number);
    seen.add(number);
  }
  return repeated;
}

function fileNumber(file: File) {
  return file.name
    .replace(/\.pdf$/i, '')
    .normalize('NFC')
    .split(/[\s._-]/, 1)[0];
}

export function matchRoster(sources: PdfSource[], roster: string) {
  const numbers = studentNumbers(roster);
  const students = new Set(numbers);
  const conflicts = duplicates(numbers);
  const byNumber = new Map<string, PdfSource>();
  const extra: string[] = [];
  for (const source of sources) {
    const number = fileNumber(source.file);
    if (byNumber.has(number)) conflicts.add(number);
    byNumber.set(number, source);
    if (!students.has(number)) extra.push(source.file.name);
  }
  const matched: PdfSource[] = [];
  const missing: string[] = [];
  for (const number of students) {
    const source = byNumber.get(number);
    if (!source) missing.push(number);
    else if (!conflicts.has(number)) matched.push(source);
  }
  return { matched, missing, extra, duplicates: [...conflicts] };
}

function safeFilename(student: string, used: Set<string>) {
  const cleaned = student.replace(/[^\p{L}\p{N}_-]/gu, '_');
  let stem = Array.from(cleaned).slice(0, 55).join('');
  if (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(stem)) stem = '_' + stem;
  let name = stem;
  let suffix = 2;
  while (used.has(name.toLowerCase())) name = `${stem}-${suffix++}`;
  used.add(name.toLowerCase());
  return name + '.pdf';
}

export function splitPlan(pages: PdfPage[], size: number, roster?: string): PdfPlan[] {
  if (!Number.isInteger(size) || size < 1 || size > maxPdfPages)
    throw new Error(`한 파일에 넣을 쪽 수를 1부터 ${maxPdfPages} 사이의 정수로 적어 주세요.`);
  const count = Math.ceil(pages.length / size);
  const students = roster === undefined ? undefined : studentNumbers(roster);
  if (students && students.length !== count)
    throw new Error(
      `파일은 ${count}개, 학번은 ${students.length}개예요. 개수를 맞추거나 일반 파일명을 선택하세요.`,
    );
  if (students && duplicates(students).size)
    throw new Error('학번이 중복돼요. 한 줄에 서로 다른 학번을 적거나 일반 파일명을 선택하세요.');
  const used = new Set<string>();
  return Array.from({ length: count }, (_, index) => {
    const student = students?.[index];
    return {
      name: student
        ? safeFilename(student, used)
        : `part-${String(index + 1).padStart(3, '0')}.pdf`,
      pages: pages.slice(index * size, (index + 1) * size),
      student,
    };
  });
}
