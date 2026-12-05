import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import type { Tx } from '../types';
import { formatMoney, monthLocative, sumBy } from '../utils';

interface Props {
  balance: number;
  month: string;
  monthTxs: Tx[];
  prevTxs: Tx[];
}

function Delta({ now, before, goodWhenUp }: { now: number; before: number; goodWhenUp: boolean }) {
  if (before === 0) return <span className="delta muted">немає даних за минулий місяць</span>;
  const pct = Math.round(((now - before) / before) * 100);
  const up = pct > 0;
  const good = pct === 0 ? null : up === goodWhenUp;
  return (
    <span className={`delta ${good === null ? 'muted' : good ? 'good' : 'bad'}`}>
      {up ? '+' : ''}
      {pct}% до минулого місяця
    </span>
  );
}

export default function Summary({ balance, month, monthTxs, prevTxs }: Props) {
  const income = sumBy(monthTxs, 'income');
  const expense = sumBy(monthTxs, 'expense');
  const net = income - expense;

  return (
    <section className="summary" aria-label="Підсумки">
      <div className="card hero">
        <div className="hero-label">Загальний баланс</div>
        <div className="hero-value">{formatMoney(balance)}</div>
        <div className="hero-net">
          За місяць: <b>{(net >= 0 ? '+' : '−') + formatMoney(Math.abs(net))}</b>
        </div>
      </div>

      <div className="card stat">
        <div className="stat-head">
          <span className="stat-icon income">
            <ArrowUpRight size={16} />
          </span>
          Доходи у {monthLocative(month)}
        </div>
        <div className="stat-value">{formatMoney(income)}</div>
        <Delta now={income} before={sumBy(prevTxs, 'income')} goodWhenUp />
      </div>

      <div className="card stat">
        <div className="stat-head">
          <span className="stat-icon expense">
            <ArrowDownRight size={16} />
          </span>
          Витрати у {monthLocative(month)}
        </div>
        <div className="stat-value">{formatMoney(expense)}</div>
        <Delta now={expense} before={sumBy(prevTxs, 'expense')} goodWhenUp={false} />
      </div>
    </section>
  );
}
