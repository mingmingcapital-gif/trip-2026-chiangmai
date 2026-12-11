import { useMemo, useState } from 'react';
import { useDraft } from '../state.jsx';
import { useTheme } from '../theme.jsx';
import photos from '../data/shopping-photos.json' with { type: 'json' };

function ProductPhoto({ photo }) {
  const [failed, setFailed] = useState(false);
  if (!photo || failed) return null;
  return (
    <figure className="pack-photo">
      <img src={photo.src} alt={photo.alt} loading="lazy" onError={() => setFailed(true)} />
      <figcaption>
        <a href={photo.href} target="_blank" rel="noreferrer">{photo.credit}</a>
      </figcaption>
    </figure>
  );
}

export function Packing() {
  const { seed, draft, togglePack, editPack } = useDraft();
  const { dark, choose } = useTheme();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const items = seed.packing.map((item) => ({
    ...item,
    ...draft.packingEdits?.[item.id],
    checked: Boolean(draft.packingChecked?.[item.id]),
    photo: photos[item.id] || null,
  }));
  const shown = useMemo(() => items.filter((item) => {
    const text = `${item.name} ${item.note || ''}`.toLowerCase();
    if (query && !text.includes(query.trim().toLowerCase())) return false;
    if (filter === 'open' && item.checked) return false;
    if (filter === 'done' && !item.checked) return false;
    return true;
  }), [items, query, filter]);
  const done = items.filter((item) => item.checked).length;
  const withPhoto = items.filter((item) => item.photo).length;

  return (
    <section className="packing" data-testid="shopping-page">
      <div className="page-card packing-tools">
        <h2>必買清單</h2>
        <p className="muted">{seed.packingNote}</p>
        <p className="muted">照片只放核對過的商品或工藝實物。沒有圖的是還沒找到可核對的照片。已有圖 {withPhoto}／{items.length}。</p>
        <div className="segmented" data-testid="shop-theme">
          <button type="button" className={dark ? '' : 'is-on'} aria-pressed={!dark} onClick={() => choose('light')}>淺色</button>
          <button type="button" className={dark ? 'is-on' : ''} aria-pressed={dark} onClick={() => choose('dark')}>暗色</button>
        </div>
        <p className="muted">已勾 {done}／{items.length}</p>
        <div className="progress" aria-hidden="true"><span style={{ width: `${(done / items.length) * 100}%` }} /></div>
        <input placeholder="搜尋" value={query} onChange={(event) => setQuery(event.target.value)} />
        <div className="segmented">
          {[['all', '全部'], ['open', '未完成'], ['done', '已完成']].map(([id, label]) => (
            <button key={id} type="button" className={filter === id ? 'is-on' : ''} onClick={() => setFilter(id)}>{label}</button>
          ))}
        </div>
      </div>
      {seed.packingCategories.map((category) => {
        const group = shown.filter((item) => item.categoryId === category.id);
        if (!group.length) return null;
        const groupDone = group.filter((item) => item.checked).length;
        return (
          <section key={category.id} className="pack-group">
            <h3 style={{ background: category.color, color: '#3E3A39' }}>{category.name} <small>{groupDone}/{group.length}</small></h3>
            <ul>
              {group.map((item) => (
                <li key={item.id} className={item.checked ? 'is-done' : ''}>
                  <ProductPhoto photo={item.photo} />
                  <label>
                    <input type="checkbox" checked={item.checked} onChange={() => togglePack(item.id)} />
                    <span>{item.name}</span>
                  </label>
                  <input className="qty" type="number" min="0" value={item.qty} onChange={(event) => editPack(item.id, { qty: Number(event.target.value) })} aria-label={`${item.name} 數量`} />
                  <input className="note" value={item.note || ''} onChange={(event) => editPack(item.id, { note: event.target.value })} aria-label={`${item.name} 備註`} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </section>
  );
}
