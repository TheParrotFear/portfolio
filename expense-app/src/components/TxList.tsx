import { Trash2 } from 'lucide-react';
import type { Tx } from '../types';
import { getCategory } from '../categories';
import { dayLabel, formatMoney } from '../utils';

interface Props {
  txs: Tx[];
  emptyText: string;
  onReset?: () => void;
  onEdit: (tx: Tx) => void;
  onDelete: (tx: Tx) => void;
}

export default function TxList({ txs, emptyText, onReset, onEdit, onDelete }: Props) {
  if (txs.length === 0) {
    return (
      <div className="list-empty">
        <p>{emptyText}</p>
        {onReset && (
          <button className="btn btn-ghost" onClick={onReset}>
            Скинути фільтри
          </button>
        )}
      </div>
    );
  }

  // Групуємо записи за днями (вони вже відсортовані від нових до старих)
  const groups: { date: string; items: Tx[]; total: number }[] = [];
  for (const t of txs) {
    let g = groups[groups.length - 1];
    if (!g || g.date !== t.date) {
      g = { date: t.date, items: [], total: 0 };
      groups.push(g);
    }
    g.items.push(t);
    g.total += t.type === 'income' ? t.amount : -t.amount;
  }

  return (
    <div className="tx-groups">
      {groups.map((g) => (
        <div key={g.date} className="tx-group">
          <div className="tx-day">
            <span>{dayLabel(g.date)}</span>
            <span className="tx-day-total">
              {g.total >= 0 ? '+' : '−'}
              {formatMoney(Math.abs(g.total))}
            </span>
          </div>
          <ul className="tx-list">
            {g.items.map((t) => {
              const cat = getCategory(t.category);
              const Icon = cat.icon;
              return (
                <li key={t.id} className="tx">
                  <button className="tx-main" onClick={() => onEdit(t)} title="Редагувати">
                    <span className="tx-icon" style={{ background: `${cat.color}22`, color: cat.color }}>
                      <Icon size={18} />
                    </span>
                    <span className="tx-text">
                      <span className="tx-note">{t.note || cat.name}</span>
                      <span className="tx-cat">{cat.name}</span>
                    </span>
                    <span className={`tx-amount ${t.type}`}>
                      {t.type === 'income' ? '+' : '−'}
                      {formatMoney(t.amount)}
                    </span>
                  </button>
                  <button className="tx-delete" onClick={() => onDelete(t)} aria-label={`Видалити: ${t.note || cat.name}`}>
                    <Trash2 size={16} />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
