export const CATEGORY_LABEL = {
  attraction: '景點',
  food: '餐飲',
  lodging: '住宿',
  transport: '交通航班',
  other: '其他',
};

export const CATEGORY_COLOR = {
  attraction: '#F6D27A',
  food: '#F2A497',
  lodging: '#A8D3E6',
  transport: '#B9DAA5',
  other: '#DED2ED',
};

export const MODE_LABEL = {
  flight: '航班',
  drive: '包車／一日團',
  grab: 'Grab／計程車',
  walk: '步行',
};

export const MODE_COLOR = {
  flight: '#4C6A8A',
  drive: '#5E8A45',
  grab: '#C47A2C',
  walk: '#C4963A',
};

export const DAY_COLORS = {
  '2026-12-23': '#C4512C',
  '2026-12-24': '#C89210',
  '2026-12-25': '#2C6E8A',
  '2026-12-26': '#3E7D45',
  '2026-12-27': '#6A4C93',
  '2026-12-28': '#C45B86',
  '2026-12-29': '#1F7A68',
  '2026-12-30': '#A35A32',
  '2026-12-31': '#1F4E79',
};

export function dayColor(date) {
  return DAY_COLORS[date] || '#3E3A39';
}

export function dayInk(date) {
  const hex = dayColor(date).replace('#', '');
  const r = Number.parseInt(hex.slice(0, 2), 16);
  const g = Number.parseInt(hex.slice(2, 4), 16);
  const b = Number.parseInt(hex.slice(4, 6), 16);
  const luminance = (r * 299 + g * 587 + b * 114) / 1000;
  return luminance > 160 ? '#3E3A39' : '#FFFFFF';
}

export const STATUS_LABEL = {
  quoted: '已查價',
  official: '官方公開',
  estimated: '估算',
  unconfirmed: '待確認',
};

export const SCOPE_LABEL = {
  person: '每人',
  vehicle: '每車',
  group: '全團',
};

export const CURRENCY_LABEL = {
  THB: '泰銖',
  TWD: '新台幣',
};

export const ZONE_LABEL = {
  'Asia/Bangkok': '清邁',
  'Asia/Taipei': '台北',
};

export const MICHELIN_LABEL = {
  star: '米其林一星',
  bib: '必比登',
  selected: 'Selected（2027）',
  'selected-2026': '2026 Selected（2027 官方頁未列）',
};
