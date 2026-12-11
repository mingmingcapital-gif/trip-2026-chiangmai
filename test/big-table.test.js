import assert from 'node:assert/strict';
import test from 'node:test';
import rows from '../src/data/big-table.json' with { type: 'json' };
import { TABLE_PLACE_IDS, enrichedRows, filterRows, matchedOnMap } from '../src/lib/big-table.js';
import { findPrivacyIssues } from '../src/lib/privacy.js';
import { DARK_TILES } from '../src/lib/basemap.js';

test('大表格是 200 筆獨立資料', () => {
  assert.equal(rows.length, 210);
  assert.equal(new Set(rows.map((row) => row.id)).size, 210);
  assert.equal(rows[0].id, '001');
  assert.equal(rows.at(-1).id, '210');
  assert.equal(rows.find((row) => row.id === '201').name, 'Yoh（โยว）');
  assert.deepEqual(findPrivacyIssues(rows), []);
  assert.doesNotMatch(DARK_TILES.url, /apikey|api_key|token=/i);
  assert.match(DARK_TILES.options.attribution, /Esri/);
  assert.match(DARK_TILES.options.attribution, /OpenStreetMap/);
  assert.doesNotMatch(DARK_TILES.url, /cartocdn/);
});

test('只配對名稱確定、而且已有座標的地點', () => {
  const enriched = enrichedRows();
  const byId = Object.fromEntries(enriched.map((row) => [row.id, row]));
  assert.equal(byId['029'].placeId, 'place-khao-soi-mae-sai');
  assert.equal(byId['001'].placeId, 'place-wat-phra-singh');
  assert.deepEqual(byId['001'].dates, ['2026-12-27']);
  assert.equal(byId['181'].placeId, 'place-north-gate-jazz');
  assert.equal(byId['201'].placeId, 'place-yoh');
  assert.deepEqual(byId['201'].dates, ['2026-12-24']);
  assert.equal(byId['202'].placeId, 'place-charlie');
  assert.deepEqual(byId['202'].dates, ['2026-12-24']);
  assert.deepEqual(byId['206'].dates, ['2026-12-28', '2026-12-29', '2026-12-30']);
  assert.equal(byId['208'].placeId, null);
  assert.equal(byId['208'].lat, null);
  assert.equal(byId['209'].placeId, 'place-jj-pad-thai');
  assert.deepEqual(byId['209'].dates, []);
  assert.equal(byId['209'].lat, 18.8085219);
  assert.equal(byId['209'].lng, 98.9638507);
  assert.equal(byId['210'].placeId, 'place-moat-house');
  assert.deepEqual(byId['210'].dates, ['2026-12-29']);
  assert.equal(byId['210'].lat, 18.7859523);
  assert.equal(byId['210'].lng, 98.9929463);
  assert.equal(byId['145'].placeId, null);
  assert.equal(byId['055'].placeId, null);
  assert.equal(byId['074'].placeId, null);
  assert.equal(byId['161'].placeId, null);
  assert.equal(byId['165'].placeId, null);
  assert.equal(byId['199'].placeId, null);
  for (const row of matchedOnMap(enriched)) {
    assert.equal(typeof row.lat, 'number');
    assert.equal(typeof row.lng, 'number');
    assert.equal(TABLE_PLACE_IDS[row.id], row.placeId);
  }
  const shown = filterRows(enriched, { cat: '避雷清單', sort: 'posts' });
  assert.equal(shown.length, 9);
  assert.ok(shown[0].posts >= shown.at(-1).posts);
});
