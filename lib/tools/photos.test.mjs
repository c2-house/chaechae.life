import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cropLayout, mergeLayout, outputError, placeMask } from '../media/photo-layout.ts';

const original = { width: 900, height: 600 };
const settings = { vertical: true, matchSize: false, gap: 0, margin: 0, align: 'center' };
const center = { turns: 0, zoom: 1, left: 50, top: 50 };

test('three receipts have exactly two gaps and no extra space after the last image', () => {
  for (const gap of [0, 10]) {
    const result = mergeLayout([original, original, original], { ...settings, gap });
    assert.equal(result.width, 900);
    assert.equal(result.height, 1800 + gap * 2);
    assert.deepEqual(
      result.placements.map((item) => item.y),
      [0, 600 + gap, 1200 + 2 * gap],
    );
  }
});

test('horizontal and vertical layouts align original sizes or shrink pictures proportionately', () => {
  const small = { width: 300, height: 200 };
  const row = mergeLayout([original, small], {
    ...settings,
    vertical: false,
    align: 'end',
    margin: 15,
    gap: 5,
  });
  assert.deepEqual(row.placements[1], { ...small, x: 920, y: 415 });
  assert.equal(row.width, 1235);
  assert.equal(row.height, 630);
  for (const vertical of [true, false]) {
    const layout = mergeLayout([original, small], { ...settings, vertical, matchSize: true });
    assert.deepEqual(layout.placements[0], { ...small, x: 0, y: 0 });
    assert.equal(layout.width, vertical ? 300 : 600);
    assert.equal(layout.height, vertical ? 400 : 200);
  }
});

test('redaction rounds outwards after moving and resizing a masked image', () => {
  const mask = { x: 10, y: 20, width: 30, height: 40 };
  const small = { width: 300, height: 200 };
  const before = mergeLayout([small, original], settings);
  const after = mergeLayout([original, small], { ...settings, matchSize: true });
  assert.deepEqual(placeMask(mask, original, before.placements[1]), { ...mask, y: 220 });
  assert.deepEqual(placeMask(mask, original, after.placements[0]), {
    x: 3,
    y: 6,
    width: 11,
    height: 14,
  });
});

test('a portrait crops to 600 square pixels and pans in rotated coordinates', () => {
  const portrait = { width: 1200, height: 1600 };
  const target = { width: 600, height: 600 };
  const centered = cropLayout(portrait, target, center);
  assert.deepEqual(centered.crop, { x: 0, y: 200, width: 1200, height: 1200 });
  assert.equal(centered.scale * centered.crop.width, target.width);
  const rotated = cropLayout(portrait, target, { ...center, turns: 1, left: 100 });
  assert.deepEqual(rotated.crop, { x: 400, y: 0, width: 1200, height: 1200 });
  const zoomed = cropLayout(portrait, target, { ...center, zoom: 3, top: 100 });
  assert.deepEqual(zoomed.crop, { x: 400, y: 1200, width: 400, height: 400 });
  assert.ok(zoomed.scale > 1);
});

test('canvas allocation is blocked for empty, fractional, too large or too wide outputs', () => {
  for (const width of [0, -1, 1.5, 16385, NaN]) assert.ok(outputError({ width, height: 1 }));
  assert.equal(outputError({ width: 4000, height: 4000 }), undefined);
  assert.ok(outputError({ width: 4000, height: 4001 }));
});
