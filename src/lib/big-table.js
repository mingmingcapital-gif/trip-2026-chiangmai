import rows from '../data/big-table.json' with { type: 'json' };
import trip from '../data/trip.json' with { type: 'json' };
import catalog from '../data/catalog.json' with { type: 'json' };
import { formatTripDate } from './time.js';

/**
 * Explicit name matches only. Each table row's distinctive name is the same
 * place already on the site. Generic dishes, different branches, and day-tour
 * products are left unmatched.
 */
export const TABLE_PLACE_IDS = {
  '001': 'place-wat-phra-singh',
  '002': 'place-wat-chedi-luang',
  '003': 'place-doi-suthep',
  '004': 'place-wat-pha-lat',
  '005': 'place-wat-umong',
  '008': 'place-wat-chiang-man',
  '009': 'place-tha-phae',
  '029': 'place-khao-soi-mae-sai',
  '030': 'place-khao-soi-khun-yai',
  '075': 'place-ristr8to',
  '076': 'place-akha-original',
  '084': 'place-roast8ry',
  '099': 'place-fah-spa',
  '118': 'place-baan-kang-wat',
  '119': 'place-wua-lai-market',
  '121': 'place-night-bazaar',
  '122': 'cat-maya',
  '123': 'cat-central-festival-muji-panpuri',
  '124': 'place-one-nimman',
  '144': 'place-jing-jai',
  '148': 'place-baan-kang-wat',
  '151': 'place-anusarn',
  '160': 'place-enp',
  '163': 'place-inthanon',
  '180': 'place-zoe',
  '181': 'place-north-gate-jazz',
  '201': 'place-yoh',
  '202': 'place-charlie',
  '203': 'place-amora',
  '204': 'place-hatyai-chicken',
  '205': 'place-dantewada',
  '206': 'place-moo-ping',
  '207': 'place-kaphrao-nuea',
  '209': 'place-jj-pad-thai',
  '210': 'place-moat-house',
};

export const CATS = ['寺廟景點', '美食小吃', '咖啡廳泰奶', '按摩SPA', '必買購物', '夜市市集', '一日遊', '酒吧夜生活', '避雷清單'];

export const RISK_COLOR = {
  高可信: '#1F7A68',
  可信: '#2C6E8A',
  留意: '#C89210',
  避雷: '#B4333A',
};

export function allRows() {
  return rows;
}

export function placeDirectory() {
  const map = new Map();
  const add = (place) => {
    if (!place?.id || place.lat == null || place.lng == null) return;
    if (!map.has(place.id)) map.set(place.id, place);
  };
  trip.places.forEach(add);
  catalog.michelin.forEach(add);
  catalog.shopping.forEach(add);
  catalog.alternatives.forEach(add);
  return map;
}

export function datesByPlace() {
  const map = new Map();
  for (const activity of trip.activities) {
    if (!activity.placeId) continue;
    const list = map.get(activity.placeId) || [];
    if (!list.includes(activity.date)) list.push(activity.date);
    map.set(activity.placeId, list);
  }
  for (const list of map.values()) list.sort();
  return map;
}

export function rowsForPlace(placeId) {
  return rows.filter((row) => TABLE_PLACE_IDS[row.id] === placeId);
}

export function enrichRow(row, places = placeDirectory(), dates = datesByPlace()) {
  const placeId = TABLE_PLACE_IDS[row.id] || null;
  const place = placeId ? places.get(placeId) : null;
  const dayList = placeId ? (dates.get(placeId) || []) : [];
  return {
    ...row,
    placeId: place ? placeId : null,
    placeName: place?.name || '',
    lat: place ? place.lat : null,
    lng: place ? place.lng : null,
    dates: dayList,
  };
}

export function enrichedRows() {
  const places = placeDirectory();
  const dates = datesByPlace();
  return rows.map((row) => enrichRow(row, places, dates));
}

export function dayHref(date) {
  return `#/plan/${date}`;
}

export function dayLabel(date) {
  return formatTripDate(date);
}

export function filterRows(list, { query = '', cat = 'all', risk = 'all', sort = 'id' } = {}) {
  const needle = query.trim().toLowerCase();
  let next = list.filter((row) => {
    if (cat !== 'all' && row.cat !== cat) return false;
    if (risk !== 'all' && row.risk !== risk) return false;
    if (!needle) return true;
    return `${row.id} ${row.name} ${row.area} ${row.note} ${row.cat}`.toLowerCase().includes(needle);
  });
  next = [...next];
  const heat = (value) => (typeof value === 'number' ? value : -1);
  if (sort === 'posts') next.sort((a, b) => heat(b.posts) - heat(a.posts) || a.id.localeCompare(b.id));
  else if (sort === 'comments') next.sort((a, b) => heat(b.comments) - heat(a.comments) || a.id.localeCompare(b.id));
  else next.sort((a, b) => a.id.localeCompare(b.id));
  return next;
}

export function matchedOnMap(list = enrichedRows()) {
  return list.filter((row) => row.lat != null && row.lng != null);
}
