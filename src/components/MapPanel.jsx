import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import routes from '../data/routes.json';
import catalog from '../data/catalog.json';
import { lineForSegment, mapsUrl, placeMapsUrl } from '../lib/geo.js';
import { MODE_COLOR, MODE_LABEL, CATEGORY_COLOR, MICHELIN_LABEL, dayColor, dayInk } from '../lib/labels.js';
import { rowsForPlace } from '../lib/big-table.js';
import { tilesFor } from '../lib/basemap.js';
import { useTheme } from '../theme.jsx';
import { formatDuration, monthDayLabel } from '../lib/time.js';
import { formatAmount } from '../lib/money.js';

const HOTEL = catalog.hotel;

function markerColor(kinds) {
  if (kinds.has('lodging')) return CATEGORY_COLOR.lodging;
  if (kinds.has('attraction')) return CATEGORY_COLOR.attraction;
  return CATEGORY_COLOR.transport;
}

function collectPlaces(activities) {
  const map = new Map();
  const add = (point, activity, kind) => {
    if (!point?.placeId || point.lat == null || point.placeId === HOTEL.id) return;
    const current = map.get(point.placeId) || {
      ...point,
      kinds: new Set(),
      activities: [],
      dates: new Set(),
    };
    current.kinds.add(kind);
    current.dates.add(activity.date);
    current.activities.push(activity);
    map.set(point.placeId, current);
  };
  for (const activity of activities) {
    if (activity.category === 'lodging' || activity.category === 'attraction' || activity.category === 'food') {
      add(activity.place, activity, activity.category);
    }
    if (activity.transport?.from) add(activity.transport.from, activity, 'hub');
    if (activity.transport?.to) add(activity.transport.to, activity, 'hub');
  }
  return [...map.values()];
}

function hotelVisits(activities) {
  return activities.filter((activity) => activity.placeId === HOTEL.id || activity.place?.placeId === HOTEL.id);
}

function nearHotel(lat, lng) {
  const dy = (lat - HOTEL.lat) * 111;
  const dx = (lng - HOTEL.lng) * 105;
  return Math.hypot(dx, dy) <= 10;
}

function pinIcon(className, color, anchor = [13, 13]) {
  return L.divIcon({
    className: 'pin',
    html: `<span class="${className}" style="--c:${color}"></span>`,
    iconSize: [26, 26],
    iconAnchor: anchor,
  });
}

function michelinClass(level) {
  if (level === 'star') return 'pin-star';
  if (level === 'bib') return 'pin-bib';
  if (level === 'selected-2026') return 'pin-old';
  return 'pin-selected';
}

function michelinColor(level) {
  if (level === 'star') return '#C89210';
  if (level === 'bib') return '#C4512C';
  if (level === 'selected-2026') return '#8A8178';
  return '#2C6E8A';
}

function fillPopup(root, place) {
  const title = document.createElement('strong');
  title.textContent = place.name;
  root.append(title);
  if (place.level) {
    const level = document.createElement('p');
    level.textContent = MICHELIN_LABEL[place.level] || place.level;
    root.append(level);
  }
  const rows = [
    ['地址', place.address],
    ['營業', place.hours],
    ['備註', place.note],
  ];
  for (const [label, value] of rows) {
    if (!value) continue;
    const row = document.createElement('p');
    row.textContent = `${label}：${value}`;
    root.append(row);
  }
  const hits = rowsForPlace(place.id || place.placeId || '');
  if (hits.length) {
    const trust = document.createElement('p');
    const risks = [...new Set(hits.map((row) => row.risk))].join('、');
    trust.textContent = `大表格：${risks}。熱度數字是估計，不是即時統計。`;
    root.append(trust);
  }
  const link = document.createElement('a');
  link.href = placeMapsUrl(place);
  link.target = '_blank';
  link.rel = 'noreferrer';
  link.textContent = 'Google 地圖';
  root.append(link);
  return root;
}

export function MapPanel({ activities, segments, days = [], day, scope, onScope, highlightKeys, onPreview, onEditSegment, onSelectDay }) {
  const holder = useRef(null);
  const mapRef = useRef(null);
  const groupRef = useRef(null);
  const playRef = useRef(() => {});
  const previewRef = useRef(onPreview);
  previewRef.current = onPreview;
  const [legsOpen, setLegsOpen] = useState(false);
  const [frame, setFrame] = useState('city');
  const [focusDate, setFocusDate] = useState(null);
  const [layers, setLayers] = useState({ michelin: false, alt: false, shop: false });
  const [rings, setRings] = useState({ 1: true, 3: true, 5: true });
  const { dark, toggle: toggleDark } = useTheme();
  const tileRef = useRef(null);
  const visible = segments.filter((segment) => {
    if (scope === 'day') return segment.date === day.date;
    if (focusDate && segment.date !== focusDate) return false;
    return true;
  });

  useEffect(() => {
    const map = L.map(holder.current, { scrollWheelZoom: true, zoomControl: true });
    groupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(holder.current);
    return () => {
      playRef.current();
      observer.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return undefined;
    const spec = tilesFor(dark);
    const layer = L.tileLayer(spec.url, spec.options).addTo(map);
    layer.bringToBack();
    tileRef.current = layer;
    return () => layer.remove();
  }, [dark]);

  useEffect(() => {
    const map = mapRef.current;
    const group = groupRef.current;
    if (!map || !group) return;
    group.clearLayers();
    const bounds = [];
    const city = [];
    const local = [];
    const focused = [];
    const remember = (lat, lng, date, flight = false, inCity = true) => {
      if (lat == null || lng == null) return;
      const point = [lat, lng];
      bounds.push(point);
      if (!flight) local.push(point);
      if (!flight && inCity && nearHotel(lat, lng)) city.push(point);
      if (date && focusDate === date && !flight) focused.push(point);
    };

    for (const km of [1, 3, 5]) {
      if (!rings[km]) continue;
      const circle = L.circle([HOTEL.lat, HOTEL.lng], {
        radius: km * 1000,
        color: dark ? '#F6D27A' : '#3E3A39',
        weight: 1.4,
        dashArray: '5 7',
        fillColor: dark ? '#F6D27A' : '#3E3A39',
        fillOpacity: 0.03,
      }).addTo(group);
      circle.bindTooltip(`${km} km`, { permanent: false, direction: 'center', opacity: 0.8 });
    }

    for (const segment of visible) {
      const line = lineForSegment(segment, routes);
      if (line.coords.length < 2) continue;
      const latlngs = line.coords.map(([lng, lat]) => [lat, lng]);
      const byDay = scope === 'trip';
      const style = byDay ? dayColor(segment.date) : (MODE_COLOR[segment.mode] || '#5E8A45');
      const dim = byDay && focusDate && segment.date !== focusDate;
      const path = L.polyline(latlngs, {
        color: !byDay && highlightKeys.includes(segment.key) ? '#A33C32' : style,
        weight: highlightKeys.includes(segment.key) || (byDay && focusDate === segment.date) ? 6 : 4,
        opacity: dim ? 0.12 : (segment.optional ? 0.55 : 0.92),
        dashArray: segment.optional || segment.mode === 'flight' ? '7 8' : (segment.mode === 'walk' ? '2 7' : null),
      }).addTo(group);
      path.bindPopup(`${monthDayLabel(segment.date)} ${segment.name}<br>${MODE_LABEL[segment.mode] || ''} · ${formatDuration(segment.durationMin)}`);
      const flight = segment.mode === 'flight';
      const inCity = (segment.distanceKm || 0) < 25;
      latlngs.forEach(([lat, lng]) => remember(lat, lng, segment.date, flight, inCity));
    }

    const shownActivities = scope === 'day' ? activities.filter((item) => item.date === day.date) : activities;
    const placeList = collectPlaces(shownActivities);
    for (const place of placeList) {
      const dates = scope === 'trip' ? [...place.dates].sort() : [day.date];
      dates.forEach((date, index) => {
        if (scope === 'trip' && focusDate && date !== focusDate) return;
        const color = scope === 'trip' ? dayColor(date) : markerColor(place.kinds);
        const marker = L.marker([place.lat, place.lng], {
          icon: pinIcon('pin-dot', color, [13 - index * 8, 13]),
          zIndexOffset: 200 + index,
        }).addTo(group);
        const root = document.createElement('div');
        root.className = 'map-pop';
        fillPopup(root, place);
        for (const activity of place.activities.filter((item) => item.date === date).slice(0, 6)) {
          const row = document.createElement('button');
          row.type = 'button';
          row.textContent = `${monthDayLabel(activity.date)} ${activity.start} ${activity.name}`;
          row.addEventListener('click', () => previewRef.current(activity));
          root.append(row);
        }
        marker.bindPopup(root);
        remember(place.lat, place.lng, date);
      });
    }

    const hotelRoot = document.createElement('div');
    hotelRoot.className = 'map-pop';
    fillPopup(hotelRoot, HOTEL);
    for (const activity of hotelVisits(shownActivities).slice(0, 8)) {
      if (scope === 'trip' && focusDate && activity.date !== focusDate) continue;
      const row = document.createElement('button');
      row.type = 'button';
      row.textContent = `${monthDayLabel(activity.date)} ${activity.start} ${activity.name}`;
      row.addEventListener('click', () => previewRef.current(activity));
      hotelRoot.append(row);
    }
    L.marker([HOTEL.lat, HOTEL.lng], {
      icon: pinIcon(dark ? 'pin-hotel is-light' : 'pin-hotel', '#3E3A39'),
      zIndexOffset: 800,
    }).addTo(group).bindPopup(hotelRoot);
    remember(HOTEL.lat, HOTEL.lng, focusDate);

    if (scope === 'trip') {
      const extras = [
        ...(layers.michelin ? catalog.michelin.map((item) => ({ ...item, klass: michelinClass(item.level), color: michelinColor(item.level) })) : []),
        ...(layers.alt ? catalog.alternatives.map((item) => ({ ...item, klass: 'pin-alt', color: '#6A4C93' })) : []),
        ...(layers.shop ? catalog.shopping.map((item) => ({ ...item, klass: 'pin-shop', color: '#1F7A68' })) : []),
      ];
      for (const item of extras) {
        if (item.lat == null || item.lng == null) continue;
        const marker = L.marker([item.lat, item.lng], {
          icon: pinIcon(item.klass, item.color, [22, 8]),
          zIndexOffset: 120,
        }).addTo(group);
        const root = document.createElement('div');
        root.className = 'map-pop';
        fillPopup(root, item);
        marker.bindPopup(root);
        remember(item.lat, item.lng);
      }
    }

    const fitThese = scope === 'day'
      ? (local.length ? local : bounds)
      : (focusDate && focused.length
        ? focused
        : (frame === 'all' ? bounds : (city.length ? city : bounds)));
    if (fitThese.length) {
      const maxZoom = scope === 'day' ? 15 : (frame === 'all' ? 9 : 14);
      map.fitBounds(fitThese, { padding: [28, 28], maxZoom });
    }
  }, [activities, segments, day, scope, highlightKeys, frame, focusDate, layers, rings, dark]);

  function previewPath() {
    playRef.current();
    const map = mapRef.current;
    const coords = visible.flatMap((segment) => (segment.mode === 'flight' ? [] : lineForSegment(segment, routes).coords));
    if (!map || coords.length < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      map.fitBounds(coords.map(([lng, lat]) => [lat, lng]), { padding: [20, 20] });
      return;
    }
    const latlngs = coords.map(([lng, lat]) => L.latLng(lat, lng));
    const marker = L.circleMarker(latlngs[0], {
      radius: 7, color: '#3E3A39', weight: 2, fillColor: '#fff', fillOpacity: 1,
    }).addTo(map);
    const started = performance.now();
    let frameId = 0;
    const step = (now) => {
      const progress = Math.min(1, (now - started) / 9000);
      const index = Math.min(latlngs.length - 1, Math.floor(progress * (latlngs.length - 1)));
      marker.setLatLng(latlngs[index]);
      if (progress < 1) frameId = requestAnimationFrame(step);
    };
    frameId = requestAnimationFrame(step);
    playRef.current = () => {
      cancelAnimationFrame(frameId);
      marker.remove();
    };
  }

  function toggleLayer(key) {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
    if (scope === 'trip' && !focusDate) setFrame('city');
  }

  return (
    <section className="map-card" data-testid={scope === 'day' ? 'day-map' : 'trip-map'}>
      <header className="map-head" style={scope === 'day' ? { background: dayColor(day.date), color: dayInk(day.date) } : undefined}>
        <div>
          <h2>{scope === 'day' ? `${monthDayLabel(day.date)} · 每日地圖` : '全程大地圖'}</h2>
          <p>{scope === 'day' ? day.summary : '行程地點按日期上色。米其林、備選與購物用圖層打開。'}</p>
        </div>
        <div className="segmented">
          <button type="button" className={scope === 'trip' ? 'is-on' : ''} onClick={() => onScope('trip')}>全程</button>
          <button type="button" className={scope === 'day' ? 'is-on' : ''} onClick={() => onScope('day')}>每日</button>
        </div>
      </header>
      <div className="map-toolbar">
        {scope === 'day' ? (
          <>
            <button type="button" onClick={previewPath}>路徑預覽</button>
            <button type="button" onClick={() => setFrame('city')}>整天概覽</button>
            <button type="button" className={dark ? 'is-on' : ''} aria-pressed={dark} data-testid="dark-map" onClick={toggleDark}>暗色地圖</button>
          </>
        ) : (
          <>
            <button type="button" className={frame === 'city' ? 'is-on' : ''} onClick={() => { setFrame('city'); setFocusDate(null); }}>清邁市區</button>
            <button type="button" className={frame === 'all' ? 'is-on' : ''} onClick={() => { setFrame('all'); setFocusDate(null); }}>含一日遊與航線</button>
            <button type="button" className={dark ? 'is-on' : ''} aria-pressed={dark} data-testid="dark-map" onClick={toggleDark}>暗色地圖</button>
          </>
        )}
      </div>
      <div className="layer-row" data-testid="map-layers">
        {scope === 'trip' ? (
          <>
            <button type="button" aria-pressed={layers.michelin} className={layers.michelin ? 'is-on' : ''} onClick={() => toggleLayer('michelin')}>米其林</button>
            <button type="button" aria-pressed={layers.alt} className={layers.alt ? 'is-on' : ''} onClick={() => toggleLayer('alt')}>備選地點</button>
            <button type="button" aria-pressed={layers.shop} className={layers.shop ? 'is-on' : ''} onClick={() => toggleLayer('shop')}>購物</button>
          </>
        ) : null}
        {[1, 3, 5].map((km) => (
          <button key={km} type="button" data-testid={`ring-${km}`} aria-pressed={Boolean(rings[km])} className={rings[km] ? 'is-on' : ''} onClick={() => setRings((prev) => ({ ...prev, [km]: !prev[km] }))}>{km} km</button>
        ))}
      </div>
      {scope === 'trip' ? (
        <div className="day-legend" data-testid="day-legend">
          {days.map((item) => (
            <button
              key={item.date}
              type="button"
              className={focusDate === item.date ? 'is-on' : ''}
              style={{ '--day': dayColor(item.date), color: focusDate === item.date ? dayInk(item.date) : undefined }}
              aria-pressed={focusDate === item.date}
              onClick={() => {
                const next = focusDate === item.date ? null : item.date;
                setFocusDate(next);
                setFrame(next ? 'focus' : 'city');
                if (next) onSelectDay?.(item);
              }}
            >
              <i />
              {monthDayLabel(item.date)}
            </button>
          ))}
        </div>
      ) : (
        <div className="legend-row">
          {Object.entries(MODE_LABEL).map(([mode, label]) => (
            <span key={mode}><i style={{ background: MODE_COLOR[mode] }} />{label}</span>
          ))}
        </div>
      )}
      {scope === 'trip' && layers.michelin ? (
        <div className="legend-row michelin-legend">
          <span><i className="swatch star" />一星</span>
          <span><i className="swatch bib" />必比登</span>
          <span><i className="swatch selected" />Selected</span>
          <span><i className="swatch old" />2026 未列</span>
        </div>
      ) : null}
      <div className={dark ? 'map-canvas is-dark' : 'map-canvas'} ref={holder} data-testid="map" />
      <section className="leg-panel">
        <button type="button" className="leg-toggle" aria-expanded={legsOpen} onClick={() => setLegsOpen((open) => !open)}>
          交通明細 {legsOpen ? '收合' : '展開'}
        </button>
        {legsOpen ? (
          <ul>
            {visible.filter((segment) => scope === 'day' || segment.mode !== 'flight' || frame === 'all' || focusDate).map((segment) => {
              const line = lineForSegment(segment, routes);
              return (
                <li key={segment.id} className={highlightKeys.includes(segment.key) ? 'is-hot' : ''}>
                  <div>
                    <strong>{monthDayLabel(segment.date)} {segment.name}</strong>
                    <small>{segment.optional ? '待決定 · ' : ''}{segment.source === 'estimated' ? '估算' : segment.source === 'manual' ? '手動' : '行程內'} · {MODE_LABEL[segment.mode]} · {formatDuration(segment.durationMin)}{segment.distanceKm != null ? ` · ${segment.distanceKm} 公里` : ''}</small>
                    {segment.warning ? <em>{segment.warning}</em> : null}
                    {line.reason ? <small>{line.reason}</small> : null}
                  </div>
                  <div className="leg-actions">
                    {segment.from && segment.to ? <a href={mapsUrl(segment.from, segment.to, segment.mode)} target="_blank" rel="noreferrer">Google 地圖</a> : null}
                    <button type="button" onClick={() => onEditSegment(segment)}>改這段</button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>
    </section>
  );
}

export function SegmentEditor({ segment, onClose, onSave }) {
  const [mode, setMode] = useState(segment.mode);
  const [durationMin, setDurationMin] = useState(segment.durationMin);
  const [amount, setAmount] = useState(segment.cost?.amount ?? '');
  const [currency, setCurrency] = useState(segment.cost?.currency || 'THB');
  return (
    <div className="dialog-back" role="presentation" onMouseDown={onClose}>
      <form className="dialog" onMouseDown={(event) => event.stopPropagation()} onSubmit={(event) => {
        event.preventDefault();
        onSave({
          mode,
          durationMin: Math.max(10, Number(durationMin) || 10),
          cost: amount === '' ? null : { amount: Number(amount), currency, scope: 'person', status: 'estimated', note: '手動填的交通費，估算' },
        });
      }}>
        <h3>改交通</h3>
        <p>{segment.name}</p>
        <label>方式
          <select value={mode} onChange={(event) => setMode(event.target.value)}>
            {Object.entries(MODE_LABEL).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <label>時長（分）<input type="number" min="10" step="5" value={durationMin} onChange={(event) => setDurationMin(event.target.value)} /></label>
        <label>費用（可空白）<input type="number" min="0" step="1" value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
        <label>幣別
          <select value={currency} onChange={(event) => setCurrency(event.target.value)}>
            {['THB', 'TWD'].map((code) => <option key={code}>{code}</option>)}
          </select>
        </label>
        {segment.cost ? <p className="muted">目前 {formatAmount(segment.cost.amount, segment.cost.currency)}</p> : null}
        <div className="row-actions">
          <button type="submit">儲存</button>
          <button type="button" onClick={onClose}>取消</button>
        </div>
      </form>
    </div>
  );
}
