import { useMemo, useState } from 'react';
import catalog from '../data/catalog.json';
import { MICHELIN_LABEL } from '../lib/labels.js';
import { placeMapsUrl } from '../lib/geo.js';

const GROUPS = [
  ['star', '米其林一星'],
  ['bib', '必比登'],
  ['selected', 'Selected（2027）'],
  ['selected-2026', '2026 Selected（2027 官方頁未列）'],
];

function Card({ item, badge }) {
  return (
    <li>
      <strong>{item.name}</strong>
      {badge ? <em className="badge">{badge}</em> : null}
      {item.address ? <small>{item.area ? `${item.area}｜` : ''}{item.address}</small> : null}
      {item.hours ? <small>營業：{item.hours}</small> : null}
      {item.note ? <small>{item.note}</small> : null}
      {item.lat != null ? <a href={placeMapsUrl(item)} target="_blank" rel="noreferrer">Google 地圖</a> : <small>沒有可靠座標，地圖不標</small>}
    </li>
  );
}

export function Places() {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('michelin');
  const needle = query.trim().toLowerCase();
  const match = (item) => !needle || `${item.name} ${item.address || ''} ${item.note || ''} ${item.area || ''}`.toLowerCase().includes(needle);
  const michelin = useMemo(() => catalog.michelin.filter(match), [needle]);
  const alts = useMemo(() => catalog.alternatives.filter(match), [needle]);
  const shops = useMemo(() => catalog.shopping.filter(match), [needle]);
  const missing = catalog.unresolved.filter(match);

  return (
    <section className="places-page" data-testid="places-page">
      <div className="page-card packing-tools">
        <h2>米其林、備選與購物</h2>
        <p className="muted">地圖上的圖層跟這份清單同一份資料。查不到座標的不放上地圖。</p>
        <input placeholder="搜尋店名或地址" value={query} onChange={(event) => setQuery(event.target.value)} />
        <div className="segmented">
          {[['michelin', '米其林'], ['alt', '備選'], ['shop', '購物'], ['missing', '待查']].map(([id, label]) => (
            <button key={id} type="button" className={tab === id ? 'is-on' : ''} onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>
      </div>
      {tab === 'michelin' ? GROUPS.map(([level, label]) => {
        const rows = michelin.filter((item) => item.level === level);
        if (!rows.length) return null;
        return (
          <section key={level} className="page-card place-group">
            <h3>{label}</h3>
            <ul>{rows.map((item) => <Card key={item.id} item={item} badge={MICHELIN_LABEL[item.level]} />)}</ul>
          </section>
        );
      }) : null}
      {tab === 'alt' ? (
        <section className="page-card place-group">
          <h3>備選地點</h3>
          <p className="muted">Threads 與想去清單裡、沒有排進當日主行程的點。營業時間若未另註，是分享文數字，未逐一核對。</p>
          <ul>{alts.map((item) => <Card key={item.id} item={item} badge={item.group} />)}</ul>
        </section>
      ) : null}
      {tab === 'shop' ? (
        <section className="page-card place-group">
          <h3>購物點</h3>
          <ul>{shops.map((item) => <Card key={item.id} item={item} />)}</ul>
        </section>
      ) : null}
      {tab === 'missing' ? (
        <section className="page-card place-group" data-testid="unresolved-list">
          <h3>待查座標（{missing.length}）</h3>
          <ul>
            {missing.map((item) => (
              <li key={item.name}>
                <strong>{item.name}</strong>
                <small>{item.address || '地址不足'}</small>
                <small>{item.reason}</small>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </section>
  );
}
