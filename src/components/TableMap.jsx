import { useEffect, useRef } from 'react';
import L from 'leaflet';
import routes from '../data/routes.json' with { type: 'json' };
import trip from '../data/trip.json' with { type: 'json' };
import { lineForSegment } from '../lib/geo.js';
import { deriveSegments, hydrateActivities } from '../lib/schedule.js';
import { dayColor } from '../lib/labels.js';
import { DARK_TILES } from '../lib/basemap.js';
import { RISK_COLOR, matchedOnMap } from '../lib/big-table.js';

export function TableMap({ rows }) {
  const holder = useRef(null);
  const signature = rows.map((row) => row.id).join(',');

  useEffect(() => {
    const matched = matchedOnMap(rows);
    const map = L.map(holder.current, { scrollWheelZoom: true, zoomControl: true });
    L.tileLayer(DARK_TILES.url, DARK_TILES.options).addTo(map);
    const group = L.layerGroup().addTo(map);
    const activities = hydrateActivities(trip.activities, trip.places, trip.days);
    const segments = deriveSegments(activities, []);
    const bounds = [];
    for (const segment of segments) {
      if (segment.mode === 'flight') continue;
      const line = lineForSegment(segment, routes);
      if (line.coords.length < 2) continue;
      const latlngs = line.coords.map(([lng, lat]) => [lat, lng]);
      L.polyline(latlngs, {
        color: dayColor(segment.date),
        weight: 4,
        opacity: 0.9,
      }).addTo(group);
      latlngs.forEach((point) => bounds.push(point));
    }
    for (const row of matched) {
      const marker = L.circleMarker([row.lat, row.lng], {
        radius: 7,
        color: '#FFFCF6',
        weight: 2,
        fillColor: RISK_COLOR[row.risk] || '#F6D27A',
        fillOpacity: 0.95,
      }).addTo(group);
      const root = document.createElement('div');
      root.className = 'map-pop';
      const title = document.createElement('strong');
      title.textContent = `${row.id} ${row.name}`;
      const meta = document.createElement('p');
      meta.textContent = `${row.risk} · ${row.area} · ${row.price}`;
      const note = document.createElement('p');
      note.textContent = row.note;
      const caveat = document.createElement('p');
      caveat.textContent = '熱度數字為 AI 彙整估計，非即時、未逐筆查證。';
      root.append(title, meta, note, caveat);
      marker.bindPopup(root);
      bounds.push([row.lat, row.lng]);
    }
    if (bounds.length) map.fitBounds(bounds, { padding: [24, 24], maxZoom: 13 });
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(holder.current);
    return () => {
      observer.disconnect();
      map.remove();
    };
  }, [signature]);

  return (
    <div className="table-map" data-testid="table-dark-map">
      <p className="muted">只畫名稱對得上、而且網站本來就有座標的項目。顏色是風險等級，線是行程每日路線。底圖是 Esri 暗色，沒有金鑰。</p>
      <div className="legend-row">
        {Object.entries(RISK_COLOR).map(([label, color]) => (
          <span key={label}><i style={{ background: color }} />{label}</span>
        ))}
      </div>
      <div className="map-canvas is-dark" ref={holder} />
    </div>
  );
}
