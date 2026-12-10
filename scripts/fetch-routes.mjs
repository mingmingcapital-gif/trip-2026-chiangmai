import { readFile, writeFile } from 'node:fs/promises';
import { hydrateActivities, deriveSegments } from '../src/lib/schedule.js';

const trip = JSON.parse(await readFile(new URL('../src/data/trip.json', import.meta.url), 'utf8'));
const activities = hydrateActivities(trip.activities, trip.places, trip.days);
const segments = deriveSegments(activities, []);
const wanted = new Map();
for (const segment of segments) {
  if (!['drive', 'grab'].includes(segment.mode)) continue;
  if (!segment.from || !segment.to || segment.from.lat == null || segment.to.lat == null) continue;
  if ((segment.distanceKm || 0) < 0.8) continue;
  const key = segment.geometryKey;
  if (!wanted.has(key)) wanted.set(key, segment);
}

const lines = {};
const quality = {};

for (const [key, segment] of wanted) {
  const url = `https://router.project-osrm.org/route/v1/driving/${segment.from.lng},${segment.from.lat};${segment.to.lng},${segment.to.lat}?overview=simplified&geometries=geojson`;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(String(response.status));
    const body = await response.json();
    if (body.code !== 'Ok') throw new Error(body.code);
    lines[key] = body.routes[0].geometry.coordinates.map(([lng, lat]) => [
      Number(lng.toFixed(5)),
      Number(lat.toFixed(5)),
    ]);
    quality[key] = 'osrm';
    const km = Math.round(body.routes[0].distance / 100) / 10;
    console.log(`OK ${key} ${km} km ${lines[key].length} pts`);
  } catch (error) {
    console.log(`MISS ${key} ${error}`);
  }
  await new Promise((resolve) => setTimeout(resolve, 350));
}

const book = {
  fetchedAt: '2026-12-10',
  drivingSource: 'https://router.project-osrm.org 公開路線，overview=simplified。不含即時路況，也沒有使用任何金鑰。Grab 與一日團都用 driving profile。',
  lines,
  quality,
};
await writeFile(new URL('../src/data/routes.json', import.meta.url), JSON.stringify(book));
console.log('wrote', Object.keys(lines).length, 'of', wanted.size);
