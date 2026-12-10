import assert from 'node:assert/strict';
import test from 'node:test';
import trip from '../src/data/trip.json' with { type: 'json' };
import catalog from '../src/data/catalog.json' with { type: 'json' };
import { hydrateActivities, deriveSegments, analyze } from '../src/lib/schedule.js';
import { findPrivacyIssues } from '../src/lib/privacy.js';
import { buildIcs } from '../src/lib/ics.js';

test('清邁行程沒有時間衝突，也沒有個資', () => {
  const activities = hydrateActivities(trip.activities, trip.places, trip.days);
  const warnings = analyze(activities, deriveSegments(activities, []));
  assert.deepEqual(warnings, {});
  assert.deepEqual(findPrivacyIssues(trip), []);
  assert.deepEqual(findPrivacyIssues(catalog), []);
  assert.equal(trip.meta.travelers, 1);
  assert.equal(trip.days[0].date, '2026-12-23');
  assert.equal(trip.days.at(-1).date, '2026-12-31');

  const out = activities.find((item) => item.id === 'act-flight-out');
  assert.equal(out.locked, true);
  assert.equal(out.start, '18:55');
  assert.equal(out.timezone, 'Asia/Taipei');
  assert.equal(out.transport.mode, 'flight');

  const back = activities.find((item) => item.id === 'act-flight-back');
  assert.equal(back.locked, true);
  assert.equal(back.start, '01:40');
  assert.equal(back.date, '2026-12-31');

  for (const id of ['act-work-28', 'act-work-29', 'act-work-30', 'act-punspace']) {
    assert.equal(activities.find((item) => item.id === id).locked, true);
  }
  assert.equal(activities.find((item) => item.id === 'act-work-28').durationMin, 540);

  const ics = buildIcs(activities, { name: trip.meta.name });
  assert.match(ics, /DTSTART;TZID=Asia\/Taipei:20261223T185500/);
  assert.match(ics, /DTSTART;TZID=Asia\/Bangkok:20261231T014000/);
  assert.match(ics, /DTSTART;TZID=Asia\/Bangkok:20261228T080000/);
  assert.match(ics, /END:VCALENDAR/);
  assert.doesNotMatch(ics, /護照|訂位代號|座位號|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
});

test('沒有座標的店不進地圖，飯店有距離圈要用的座標', () => {
  assert.equal(catalog.hotel.lat, 18.78374);
  assert.equal(catalog.hotel.lng, 98.99915);
  for (const item of catalog.unresolved) {
    assert.equal(item.lat, undefined);
    assert.ok(item.reason);
  }
  const pinned = [...catalog.michelin, ...catalog.shopping, ...catalog.alternatives];
  for (const item of pinned) {
    if (item.lat == null) continue;
    assert.equal(typeof item.lat, 'number');
    assert.equal(typeof item.lng, 'number');
  }
  assert.ok(catalog.michelin.some((item) => item.level === 'star' && item.lat != null));
  assert.ok(catalog.michelin.some((item) => item.level === 'bib'));
  assert.ok(catalog.michelin.some((item) => item.level === 'selected'));
});
