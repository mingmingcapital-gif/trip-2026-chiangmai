import assert from 'node:assert/strict';
import test from 'node:test';
import { DAY_COLORS, dayColor } from '../src/lib/labels.js';

test('12/23 到 12/31 每天顏色都不一樣', () => {
  const dates = Object.keys(DAY_COLORS);
  assert.deepEqual(dates[0], '2026-12-23');
  assert.deepEqual(dates.at(-1), '2026-12-31');
  assert.equal(dates.length, 9);
  assert.equal(new Set(Object.values(DAY_COLORS)).size, 9);
  for (const date of dates) assert.equal(dayColor(date), DAY_COLORS[date]);
});
