import assert from 'node:assert/strict';
import test from 'node:test';
import { zonedToUtc, formatDuration, formatTripDate, annotateDates } from '../src/lib/time.js';

test('清邁與台北的時差', () => {
  assert.equal(zonedToUtc('2026-12-23', '22:00', 'Asia/Bangkok').toISOString(), '2026-12-23T15:00:00.000Z');
  assert.equal(zonedToUtc('2026-12-23', '18:55', 'Asia/Taipei').toISOString(), '2026-12-23T10:55:00.000Z');
  assert.equal(zonedToUtc('2026-12-31', '01:40', 'Asia/Bangkok').toISOString(), '2026-12-30T18:40:00.000Z');
});

test('2026-12-23 是星期三，日期帶星期', () => {
  assert.equal(formatTripDate('2026-12-23'), '12/23（三）');
  assert.equal(formatTripDate('2026-12-24'), '12/24（四）');
  assert.equal(formatTripDate('2026-12-28'), '12/28（一）');
  assert.equal(formatTripDate('2026-12-31'), '12/31（四）');
  assert.equal(annotateDates('12/30 22:30 出發，01:40 起飛'), '12/30（三） 22:30 出發，01:40 起飛');
});

test('時長不滿一小時用分，滿一小時用時分', () => {
  assert.equal(formatDuration(45), '45 分');
  assert.equal(formatDuration(60), '1 小時');
  assert.equal(formatDuration(90), '1 小時 30 分');
});
