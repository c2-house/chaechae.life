import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crc32 } from 'node:zlib';
import { pngPixels } from '../media/png-pixels.ts';
import { addDays, dateInterval } from './calendar.ts';
import { comparePrices } from './unit-price.ts';

test('calendar arithmetic crosses leap, century, year and supported date boundaries', () => {
  assert.equal(addDays('2000-02-28', 1), '2000-02-29');
  assert.equal(addDays('1900-02-28', 1), '1900-03-01');
  assert.equal(addDays('2024-03-01', -1), '2024-02-29');
  assert.equal(addDays('0099-12-31', 1), '0100-01-01');
  assert.equal(addDays('0001-01-01', 0), '0001-01-01');
  for (const [date, days] of [
    ['9999-12-31', 1],
    ['0001-01-01', -1],
    ['2023-02-29', 0],
    ['2024-01-01', 1.5],
  ])
    assert.throws(() => addDays(date, days));
});

test('D-day and weekday counts respect both directions, the starting day and whole weeks', () => {
  for (const [from, to, include, difference, days, weekdays] of [
    ['2024-02-29', '2024-02-29', false, 0, 0, 0],
    ['2024-02-29', '2024-02-29', true, 0, 1, 1],
    ['2024-03-02', '2024-03-02', true, 0, 1, 0],
    ['2024-03-01', '2024-03-04', false, 3, 3, 1],
    ['2024-03-01', '2024-03-04', true, 3, 4, 2],
    ['2024-03-03', '2024-03-01', false, -2, 2, 1],
    ['2024-03-11', '2024-02-29', false, -11, 11, 7],
    ['2024-03-01', '2024-03-15', true, 14, 15, 11],
  ])
    assert.deepEqual(dateInterval(from, to, include), { difference, days, weekdays });
});

const product = (name, price, amount, unit, packs = '1') => ({ name, price, amount, unit, packs });

test('prices include all packs and rank exact ratios within weight, volume and count', () => {
  const groups = comparePrices([
    product('A', '1500', '0.15', 'kg', '2'),
    product('B', '1000', '200', 'g'),
    product('C', '501', '100', 'g'),
    product('D', '3000', '500', 'mL', '6'),
    product('E', '1001', '1', 'L'),
    product('F', '100', '5', '개', '2'),
  ]);
  assert.deepEqual(
    groups.map((group) => group.rows.map(({ price, label }) => [price, label])),
    [
      [
        ['500원', '공동 최저가'],
        ['500원', '공동 최저가'],
        ['501원', ''],
      ],
      [
        ['100원', '최저가'],
        ['100.1원', ''],
      ],
      [['10원', '단독 항목']],
    ],
  );
  const close = comparePrices([
    product('A', '1', '100000000', 'g'),
    product('B', '1', '100000001', 'g'),
  ]);
  assert.equal(close[0].rows[0].name, 'B');
  assert.equal(close[0].rows[0].label, '최저가');
  assert.equal(close[0].rows[0].price, '0.0001원 미만');
  assert.equal(
    comparePrices([product('A', '999999999999', '0.000003', 'g')])[0].rows[0].price,
    '33,333,333,333,300,000,000원',
  );
  assert.equal(comparePrices([product('', '0', '1', 'g')])[0].rows[0].price, '0원');
});

test('zero sizes, fractional counts and unsupported numeric formats are rejected', () => {
  for (const item of [
    product('', '1', '0', 'L'),
    product('', '1', '2', '개', '0'),
    product('', '2', '0.1', '개'),
    product('', '-1', '1', 'g'),
    product('', '', '1', 'g'),
    product('', '2', '999999999999.000001', '개'),
    product('', '2', '1e3', 'g'),
  ])
    assert.throws(() => comparePrices([item]));
});

test('PNG export retains the pixel stream and drops ancillary metadata and trailing bytes', async () => {
  const plain = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==',
    'base64',
  );
  function chunk(type, data) {
    const body = Buffer.concat([Buffer.from(type), data]);
    const packed = Buffer.alloc(body.length + 8);
    packed.writeUInt32BE(data.length);
    body.copy(packed, 4);
    packed.writeUInt32BE(crc32(body), 4 + body.length);
    return packed;
  }
  const extra = ['eXIf', 'iTXt', 'tEXt', 'zTXt', 'pHYs', 'iCCP'].map((type) =>
    chunk(type, Buffer.from('private')),
  );
  const input = new Blob([
    plain.subarray(0, 33),
    ...extra,
    plain.subarray(33),
    'trailing private data',
  ]);
  assert.deepEqual(Buffer.from(await (await pngPixels(input)).arrayBuffer()), plain);
  await assert.rejects(() => pngPixels(new Blob([plain.subarray(0, -3)])));
});
