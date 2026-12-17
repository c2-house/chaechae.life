import { diffArrays } from 'diff';

export type CompareOptions = { ignoreSpaces: boolean; ignoreBreaks: boolean };
type Line = { text: string; start: number; line: number };
type Part = { text: string; changed: boolean };
type Fragment = { start: number; text: string; kind: string };
export type ChangeRow = {
  before?: Line;
  after?: Line;
  left: Part[];
  right: Part[];
  label: string;
  details: { kind: string; from?: Fragment; to?: Fragment }[];
};

function lines(text: string, ignoreBreaks: boolean) {
  if (!text) return [];
  if (ignoreBreaks) return [{ text, start: 0, line: 1 }];
  let start = 0;
  return text.split('\n').map((value, index) => {
    const line = { text: value, start, line: index + 1 };
    start += value.length + 1;
    return line;
  });
}

function normalize(value: string, options: CompareOptions) {
  if (options.ignoreBreaks) value = value.replace(/\n/g, '');
  if (options.ignoreSpaces) value = value.replace(/[^\S\n]/g, '');
  return value;
}

function fragments(line: Line | undefined) {
  if (!line) return [];
  const pattern =
    /https?:\/\/[^\s<>"'()]+|(?:\d{2,4}[-./년]\s*)?\d{1,2}[-./월]\s*\d{1,2}일?(?![\d%원])|(?:오전\s*|오후\s*)?\d{1,2}(?::\d{2}(?::\d{2})?|시(?:\s*\d{1,2}분)?)|(?:[₩$€]\s*)?[-+]?\d+(?:,\d{3})*(?:\.\d+)?(?:\s*(?:%|퍼센트|만\s*원|원|달러|엔))?/giu;
  return Array.from(line.text.matchAll(pattern), (match) => {
    const text = match[0].trim().replace(/[.,!?]+$/, '');
    let kind = '숫자';
    if (/^https?:/i.test(text)) kind = 'URL';
    else if (/%|퍼센트/.test(text)) kind = '퍼센트';
    else if (/[₩$€원엔]|달러/.test(text)) kind = '금액';
    else if (/시|:/.test(text)) kind = '시간';
    else if (/년|월|일|[0-9][/-]\d|\d+\.\d+\./.test(text)) kind = '날짜';
    return { text, kind, start: line.start + match.index + match[0].indexOf(text) };
  });
}

function importantChanges(
  before: Line | undefined,
  after: Line | undefined,
  options: CompareOptions,
) {
  const a = fragments(before);
  const b = fragments(after);
  const details: ChangeRow['details'] = [];
  const matched = new Set<Fragment>();
  const keys = (values: Fragment[]) => values.map((item) => normalize(item.text, options));
  const diff = diffArrays(keys(a), keys(b), { maxEditLength: 1200 });
  if (!diff) throw new Error('바뀐 숫자와 링크가 너무 많아요. 글을 나눠 비교해 주세요.');
  let left = 0,
    right = 0;
  for (const [index, part] of diff.entries()) {
    if (part.removed) {
      const next = diff[index + 1];
      const added = next?.added ? b.slice(right, right + next.count) : [];
      for (const from of a.slice(left, left + part.count)) {
        const to = added.find(
          (candidate) => candidate.kind === from.kind && !matched.has(candidate),
        );
        if (to) matched.add(to);
        details.push({ kind: from.kind, from, to });
      }
    } else if (part.added) {
      for (const to of b.slice(right, right + part.count)) {
        if (!matched.has(to)) details.push({ kind: to.kind, to });
      }
    }
    if (!part.added) left += part.count;
    if (!part.removed) right += part.count;
  }
  return details;
}

function highlight(before: Line | undefined, after: Line | undefined, options: CompareOptions) {
  const chars = (line?: Line) =>
    Array.from((line?.text ?? '').matchAll(/[\s\S]/gu)).filter((match) =>
      normalize(match[0], options),
    );
  const a = chars(before),
    b = chars(after);
  const delta =
    before && after
      ? diffArrays(
          a.map((m) => m[0]),
          b.map((m) => m[0]),
          { maxEditLength: 1600 },
        )
      : undefined;
  function parts(line: Line | undefined, values: RegExpExecArray[], side: 'removed' | 'added') {
    if (!line) return [];
    if (!delta) return [{ text: line.text, changed: true }];
    const result: Part[] = [];
    let start = 0,
      position = 0;
    for (const part of delta) {
      if (side === 'removed' ? part.added : part.removed) continue;
      const end = values[position + part.count]?.index ?? line.text.length;
      result.push({ changed: !!part[side], text: line.text.slice(start, end) });
      position += part.count;
      start = end;
    }
    return result;
  }
  return { left: parts(before, a, 'removed'), right: parts(after, b, 'added') };
}

export function compareTexts(original: string, revised: string, options: CompareOptions) {
  const a = lines(original, options.ignoreBreaks),
    b = lines(revised, options.ignoreBreaks);
  const keys = (values: Line[]) => values.map((item) => normalize(item.text, options));
  const delta = diffArrays(keys(a), keys(b), { maxEditLength: 1600 });
  if (!delta) throw new Error('변경된 줄이 너무 많아요. 글을 나눠 비교해 주세요.');
  const rows: ChangeRow[] = [];
  let left = 0,
    right = 0;
  for (let index = 0; index < delta.length; index++) {
    const part = delta[index];
    if (!part.added && !part.removed) {
      left += part.count;
      right += part.count;
      continue;
    }
    const removed = part.removed ? part.count : 0;
    const added = part.added ? part.count : delta[index + 1]?.added ? delta[++index].count : 0;
    for (let i = 0; i < Math.max(removed, added); i++) {
      const before = i < removed ? a[left + i] : undefined;
      const after = i < added ? b[right + i] : undefined;
      rows.push({
        before,
        after,
        label: before ? (after ? '수정' : '삭제') : '추가',
        ...highlight(before, after, options),
        details: importantChanges(before, after, options),
      });
    }
    left += removed;
    right += added;
  }
  return rows;
}
