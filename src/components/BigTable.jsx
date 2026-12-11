import { useMemo, useState } from 'react';
import { CATS, RISK_COLOR, dayHref, dayLabel, enrichedRows, filterRows } from '../lib/big-table.js';
import { TableMap } from './TableMap.jsx';

const VIDEOS = [
  { href: 'https://www.instagram.com/share/BAU64iqzlV', title: 'IG 分享 1' },
  { href: 'https://www.instagram.com/reel/DcGTl27yaFu/', title: 'IG 短片 2' },
  { href: 'https://www.instagram.com/reel/DfGjYK8S1HQ/', title: 'IG 短片 3' },
];

export function BigTable() {
  const all = useMemo(() => enrichedRows(), []);
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('all');
  const [risk, setRisk] = useState('all');
  const [sort, setSort] = useState('id');
  const [open, setOpen] = useState('');
  const [view, setView] = useState('list');
  const shown = useMemo(
    () => filterRows(all, { query, cat, risk, sort }),
    [all, query, cat, risk, sort],
  );

  return (
    <section className="big-table" data-testid="big-table-page">
      <div className="page-card">
        <h2>清邁大表格</h2>
        <p>多位不同創作者都提到、價格與細節一致，才算可信。只有一篇在推、留言都在要連結，或明寫 sponsored，就列為留意或避雷。</p>
        <p className="heat-note" data-testid="heat-note">熱度數字為 AI 彙整估計，非即時、未逐筆查證。</p>
        <div className="segmented">
          <button type="button" className={view === 'list' ? 'is-on' : ''} onClick={() => setView('list')}>表格</button>
          <button type="button" className={view === 'map' ? 'is-on' : ''} onClick={() => setView('map')}>暗黑地圖</button>
        </div>
      </div>
      {view === 'map' ? <TableMap rows={shown} /> : (
        <>
          <div className="page-card packing-tools">
            <input placeholder="搜尋名稱、區域、說明" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="搜尋大表格" />
            <label>分類
              <select value={cat} onChange={(event) => setCat(event.target.value)}>
                <option value="all">全部分類</option>
                {CATS.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label>風險
              <select value={risk} onChange={(event) => setRisk(event.target.value)}>
                <option value="all">全部風險</option>
                {Object.keys(RISK_COLOR).map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label>排序
              <select value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="id">編號</option>
                <option value="posts">貼文數高到低</option>
                <option value="comments">留言數高到低</option>
              </select>
            </label>
            <p data-testid="table-count">顯示 {shown.length} / {all.length} 項</p>
          </div>
          <ul className="big-list">
            {shown.map((row) => {
              const expanded = open === row.id;
              return (
                <li key={row.id} className={expanded ? 'is-open' : ''}>
                  <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? '' : row.id)}>
                    <span className="big-id">{row.id}</span>
                    <span className="risk-pill" style={{ background: RISK_COLOR[row.risk] }}>{row.risk}</span>
                    <strong>{row.name}</strong>
                    <small>{row.cat} · {row.area} · {row.price}</small>
                    <small>貼文 {row.posts ?? '—'} · 愛心 {row.likes} · 留言 {row.comments ?? '—'}</small>
                  </button>
                  {row.dates.length ? (
                    <p className="in-trip">已在行程
                      {row.dates.map((date) => (
                        <a key={date} href={dayHref(date)}>{dayLabel(date)}</a>
                      ))}
                    </p>
                  ) : null}
                  {expanded ? <p className="big-note">{row.note}</p> : null}
                </li>
              );
            })}
          </ul>
        </>
      )}
      <div className="page-card">
        <h3>參考影片</h3>
        <ul className="link-cards">
          {VIDEOS.map((item) => (
            <li key={item.href}><a href={item.href} target="_blank" rel="noreferrer">{item.title}</a></li>
          ))}
        </ul>
      </div>
      <p className="muted">出發前再確認：營業時間與價格會變；避雷項先問價、談好再拍；大象與一日遊走官方管道訂。</p>
    </section>
  );
}
