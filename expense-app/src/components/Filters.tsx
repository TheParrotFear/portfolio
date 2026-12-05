import { useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';
import type { TxType } from '../types';
import { CATEGORIES } from '../categories';

interface Props {
  type: 'all' | TxType;
  onType: (t: 'all' | TxType) => void;
  category: string | null;
  onCategory: (c: string | null) => void;
  query: string;
  onQuery: (q: string) => void;
}

const TYPES: { id: 'all' | TxType; label: string }[] = [
  { id: 'all', label: 'Усі' },
  { id: 'expense', label: 'Витрати' },
  { id: 'income', label: 'Доходи' },
];

export default function Filters(p: Props) {
  const cats = CATEGORIES.filter((c) => p.type === 'all' || c.types.includes(p.type));
  const chipsRef = useRef<HTMLDivElement>(null);

  // Якщо категорію вибрали на графіку — прокручуємо рядок фільтрів до активної кнопки
  useEffect(() => {
    const row = chipsRef.current;
    const chip = row?.querySelector<HTMLElement>('.chip.active');
    if (row && chip) row.scrollTo({ left: chip.offsetLeft - row.clientWidth / 2 + chip.clientWidth / 2, behavior: 'smooth' });
  }, [p.category]);

  return (
    <div className="filters">
      <div className="filters-top">
        <h2 className="card-title">Записи</h2>
        <div className="segmented" role="tablist" aria-label="Тип записів">
          {TYPES.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={p.type === t.id}
              className={p.type === t.id ? 'active' : ''}
              onClick={() => {
                p.onType(t.id);
                const cat = CATEGORIES.find((c) => c.id === p.category);
                if (cat && t.id !== 'all' && !cat.types.includes(t.id)) p.onCategory(null);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <label className="search">
        <Search size={17} />
        <input
          type="search"
          placeholder="Пошук за коментарем"
          value={p.query}
          onChange={(e) => p.onQuery(e.target.value)}
        />
        {p.query && (
          <button className="search-clear" onClick={() => p.onQuery('')} aria-label="Очистити пошук">
            <X size={15} />
          </button>
        )}
      </label>

      <div className="chips" ref={chipsRef} role="group" aria-label="Категорії">
        <button className={`chip ${p.category === null ? 'active' : ''}`} onClick={() => p.onCategory(null)}>
          Усі категорії
        </button>
        {cats.map((c) => {
          const Icon = c.icon;
          const active = p.category === c.id;
          return (
            <button
              key={c.id}
              className={`chip ${active ? 'active' : ''}`}
              style={active ? { background: c.color, borderColor: c.color } : undefined}
              onClick={() => p.onCategory(active ? null : c.id)}
              aria-pressed={active}
            >
              <Icon size={14} style={active ? undefined : { color: c.color }} />
              {c.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
