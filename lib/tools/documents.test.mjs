import assert from 'node:assert/strict';
import test from 'node:test';
import { readSheet } from 'read-excel-file/universal-single-thread';
import { unzipSync, strFromU8 } from 'fflate';
import { readCsv, exampleCsv, numberIssues, suggestColumns } from './csv.ts';
import { checkedWorkbook } from './excel.ts';
import { compareTexts } from './text-diff.ts';

function parse(text) {
  return readCsv(new TextEncoder().encode(text).buffer, 'utf-8', ',');
}
test('reopening the CSV example preserves all four IDs, number types and quantity total', async () => {
  const rows = parse('\ufeff' + exampleCsv);
  const kinds = suggestColumns(rows, true);
  assert.deepEqual(kinds, ['text', 'text', 'number']);
  const output = await checkedWorkbook({ rows, header: true, kinds }, () => {});
  assert.equal(output.count, 2);
  assert.equal(output.matched, 4);
  const result = await readSheet(output.blob);
  assert.deepEqual(
    result.slice(1).map((row) => row.slice(0, 2)),
    rows.slice(1).map((row) => row.slice(0, 2)),
  );
  assert.equal(result[1][1].length, 18);
  assert.equal(result[1][2] + result[2][2], 7);
  assert.equal(
    numberIssues({ rows, header: true, kinds: ['number', 'number', 'number'] }).length,
    4,
  );
});
test('CSV quoted fields, tabs, CP949, empty cells and formulas stay literal', async () => {
  const rows = parse('name,note,link,code\n"one, ""two""","줄1\n줄2",,=1+1');
  assert.deepEqual(rows[1], ['one, "two"', '줄1\n줄2', '', '=1+1']);
  const output = await checkedWorkbook(
    { rows, header: true, kinds: suggestColumns(rows, true) },
    () => {},
  );
  const xml = unzipSync(new Uint8Array(await output.blob.arrayBuffer()));
  assert.doesNotMatch(strFromU8(xml['xl/worksheets/sheet1.xml']), /<f[ >]/);
  assert.equal((await readSheet(output.blob))[1][3], '=1+1');
  assert.deepEqual(
    readCsv(Uint8Array.from([0xc7, 0xd1, 0xb1, 0xdb, 9, 48, 49]).buffer, 'euc-kr', '\t'),
    [['한글', '01']],
  );
  assert.throws(() => parse('a,b\n"abc,def'));
  assert.throws(() => parse('a,'.repeat(101)));
  assert.throws(() => parse('\u0000'));
});

const standard = { ignoreSpaces: false, ignoreBreaks: false };
test('classroom changes preserve source positions and the deleted sentence', () => {
  const original = '발표는 금요일 오후 2시에 301호에서 진행합니다.\n노트북을 지참해 주세요.';
  const revised = '발표는 금요일 오후 4시에 302호에서 진행합니다.';
  const rows = compareTexts(original, revised, standard);
  assert.deepEqual(
    rows.map((row) => row.label),
    ['수정', '삭제'],
  );
  assert.deepEqual(
    rows[0].details.map((item) => [item.kind, item.from.text, item.to.text]),
    [
      ['시간', '오후 2시', '오후 4시'],
      ['숫자', '301', '302'],
    ],
  );
  assert.equal(rows[1].before.text, '노트북을 지참해 주세요.');
  assert.equal(rows[0].details[1].from.start, original.indexOf('301'));
});
test('date, amounts, percentages, deleted URLs and independent whitespace options', () => {
  const diff = compareTexts(
    '2026-03-20 10,000원 5% https://example.org',
    '2026-03-21 12,000원 7%',
    standard,
  );
  assert.deepEqual(
    diff[0].details.map((x) => x.kind),
    ['날짜', '금액', '퍼센트', 'URL'],
  );
  assert.equal(diff[0].details.at(-1).to, undefined);
  assert.deepEqual(compareTexts('한 글', '한글', { ...standard, ignoreSpaces: true }), []);
  assert.deepEqual(compareTexts('한\n글', '한글', { ...standard, ignoreBreaks: true }), []);
  assert.equal(compareTexts('한\n글', '한글', { ...standard, ignoreSpaces: true }).length, 2);
  const original = '작업\n  7%';
  assert.equal(
    compareTexts(original, '작업 8%', { ignoreSpaces: true, ignoreBreaks: true })[0].details[0].from
      .start,
    original.indexOf('7'),
  );
  assert.equal(compareTexts('', '<script>alert(1)</script>', standard)[0].label, '추가');
  assert.equal(compareTexts('이전', '', standard)[0].label, '삭제');
});
