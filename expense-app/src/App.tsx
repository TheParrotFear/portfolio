import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import type { Tx, TxType } from './types';
import { useTheme, useTransactions } from './storage';
import { currentMonthKey, exportCSV, shiftMonth, sumBy } from './utils';
import { makeDemoData } from './demo';
import Header from './components/Header';
import Summary from './components/Summary';
import Charts from './components/Charts';
import Filters from './components/Filters';
import TxList from './components/TxList';
import TxModal from './components/TxModal';
import EmptyStart from './components/EmptyStart';
import Toast, { type ToastData } from './components/Toast';

export default function App() {
  const { txs, setTxs, save, remove } = useTransactions();
  const { theme, toggle } = useTheme();

  const [month, setMonth] = useState(currentMonthKey);
  const [category, setCategory] = useState<string | null>(null);
  const [type, setType] = useState<'all' | TxType>('all');
  const [query, setQuery] = useState('');
  /** null — форма закрита, 'new' — новий запис, Tx — редагування */
  const [editing, setEditing] = useState<Tx | 'new' | null>(null);
  const [toast, setToast] = useState<ToastData | null>(null);

  const monthTxs = useMemo(() => txs.filter((t) => t.date.startsWith(month)), [txs, month]);
  const prevMonthTxs = useMemo(() => {
    const prev = shiftMonth(month, -1);
    return txs.filter((t) => t.date.startsWith(prev));
  }, [txs, month]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return monthTxs
      .filter((t) => (type === 'all' ? true : t.type === type))
      .filter((t) => (category ? t.category === category : true))
      .filter((t) => (q ? t.note.toLowerCase().includes(q) : true))
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }, [monthTxs, type, category, query]);

  const closeModal = useCallback(() => setEditing(null), []);
  const closeToast = useCallback(() => setToast(null), []);

  const balance = useMemo(() => sumBy(txs, 'income') - sumBy(txs, 'expense'), [txs]);

  // Гарячі клавіші: N — новий запис, ← → — зміна місяця
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (editing || e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (e.key === 'n' || e.key === 'т') setEditing('new');
      if (e.key === 'ArrowLeft') setMonth((m) => shiftMonth(m, -1));
      if (e.key === 'ArrowRight') setMonth((m) => shiftMonth(m, 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editing]);

  function handleSave(tx: Tx, isNew: boolean) {
    save(tx);
    setEditing(null);
    if (!tx.date.startsWith(month)) setMonth(tx.date.slice(0, 7));
    // Щоб щойно збережений запис був видно у списку, знімаємо фільтри, які його ховають
    if (category && category !== tx.category) setCategory(null);
    if (type !== 'all' && type !== tx.type) setType('all');
    setToast({ message: isNew ? 'Запис додано' : 'Зміни збережено' });
  }

  function handleDelete(tx: Tx) {
    remove(tx.id);
    setEditing(null);
    setToast({ message: 'Запис видалено', action: { label: 'Повернути', run: () => save(tx) } });
  }

  function loadDemo() {
    setTxs(makeDemoData());
    setMonth(currentMonthKey());
    setToast({ message: 'Демо-дані додано' });
  }

  function clearAll() {
    if (!confirm('Видалити всі записи? Цю дію не можна скасувати.')) return;
    setTxs([]);
    setCategory(null);
    setQuery('');
  }

  const hasFilters = category !== null || type !== 'all' || query !== '';

  return (
    <div className="app">
      <Header
        month={month}
        onMonth={setMonth}
        theme={theme}
        onTheme={toggle}
        onAdd={() => setEditing('new')}
        onExport={() => exportCSV(txs)}
        onClear={clearAll}
        canExport={txs.length > 0}
      />

      {txs.length === 0 ? (
        <EmptyStart onDemo={loadDemo} onAdd={() => setEditing('new')} />
      ) : (
        <main className="layout">
          <div className="col-main">
            <Summary balance={balance} month={month} monthTxs={monthTxs} prevTxs={prevMonthTxs} />
            <Charts
              month={month}
              monthTxs={monthTxs}
              theme={theme}
              selected={category}
              onSelect={(id) => {
                setCategory((c) => (c === id ? null : id));
                if (type === 'income') setType('all');
              }}
            />
          </div>

          <section className="card col-list" aria-label="Записи">
            <Filters
              type={type}
              onType={setType}
              category={category}
              onCategory={setCategory}
              query={query}
              onQuery={setQuery}
            />
            <TxList
              txs={visible}
              emptyText={
                monthTxs.length === 0
                  ? 'У цьому місяці ще немає записів'
                  : 'Нічого не знайдено за цими фільтрами'
              }
              onReset={
                hasFilters
                  ? () => {
                      setCategory(null);
                      setType('all');
                      setQuery('');
                    }
                  : undefined
              }
              onEdit={setEditing}
              onDelete={handleDelete}
            />
          </section>
        </main>
      )}

      <footer className="footer">Демо-проєкт · Shad0wChas3</footer>

      <button className="fab" onClick={() => setEditing('new')} aria-label="Додати запис">
        <Plus size={26} strokeWidth={2.5} />
      </button>

      {editing && (
        <TxModal
          tx={editing === 'new' ? null : editing}
          defaultMonth={month}
          onClose={closeModal}
          onSave={handleSave}
          onDelete={handleDelete}
        />
      )}

      <Toast data={toast} onDone={closeToast} />
    </div>
  );
}
