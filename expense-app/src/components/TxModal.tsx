import { useEffect, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Tx, TxType } from '../types';
import { categoriesFor } from '../categories';
import { currentMonthKey, newId, todayISO } from '../utils';

interface Props {
  /** null — створення нового запису */
  tx: Tx | null;
  /** Місяць, який зараз відкрито: нова дата за замовчуванням ставиться в нього */
  defaultMonth: string;
  onClose: () => void;
  onSave: (tx: Tx, isNew: boolean) => void;
  onDelete: (tx: Tx) => void;
}

export default function TxModal({ tx, defaultMonth, onClose, onSave, onDelete }: Props) {
  const isNew = tx === null;
  const [type, setType] = useState<TxType>(tx?.type ?? 'expense');
  const [amount, setAmount] = useState(tx ? String(tx.amount).replace('.', ',') : '');
  const [category, setCategory] = useState(tx?.category ?? 'food');
  const [date, setDate] = useState(
    tx?.date ?? (defaultMonth === currentMonthKey() ? todayISO() : `${defaultMonth}-01`),
  );
  const [note, setNote] = useState(tx?.note ?? '');
  const [error, setError] = useState('');
  const amountRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    amountRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const cats = categoriesFor(type);

  function switchType(t: TxType) {
    setType(t);
    if (!categoriesFor(t).some((c) => c.id === category)) {
      setCategory(t === 'income' ? 'salary' : 'food');
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const value = Number(amount.replace(/\s/g, '').replace(',', '.'));
    if (!Number.isFinite(value) || value <= 0) {
      setError('Вкажіть суму більше нуля');
      amountRef.current?.focus();
      return;
    }
    if (!date) {
      setError('Вкажіть дату');
      return;
    }
    onSave(
      {
        id: tx?.id ?? newId(),
        type,
        amount: Math.round(value * 100) / 100,
        category,
        date,
        note: note.trim(),
      },
      isNew,
    );
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal" onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-head">
          <h2 id="modal-title">{isNew ? 'Новий запис' : 'Редагування'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Закрити">
            <X size={20} />
          </button>
        </div>

        <div className={`segmented wide type-${type}`} role="tablist">
          <button type="button" role="tab" aria-selected={type === 'expense'} className={type === 'expense' ? 'active' : ''} onClick={() => switchType('expense')}>
            Витрата
          </button>
          <button type="button" role="tab" aria-selected={type === 'income'} className={type === 'income' ? 'active' : ''} onClick={() => switchType('income')}>
            Дохід
          </button>
        </div>

        <label className="amount-field">
          <span className="sr-only">Сума</span>
          <input
            ref={amountRef}
            inputMode="decimal"
            placeholder="0"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value.replace(/[^\d.,\s]/g, ''));
              setError('');
            }}
            aria-invalid={!!error}
          />
          <span className="amount-cur">₴</span>
        </label>
        {error && <p className="form-error">{error}</p>}

        <fieldset className="cat-grid">
          <legend>Категорія</legend>
          {cats.map((c) => {
            const Icon = c.icon;
            const active = c.id === category;
            return (
              <button
                type="button"
                key={c.id}
                className={`cat-option ${active ? 'active' : ''}`}
                style={{ ['--cat' as string]: c.color }}
                onClick={() => setCategory(c.id)}
                aria-pressed={active}
              >
                <span className="cat-option-icon">
                  <Icon size={18} />
                </span>
                {c.name}
              </button>
            );
          })}
        </fieldset>

        <div className="form-row">
          <label className="field">
            <span>Дата</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <label className="field grow">
            <span>Коментар</span>
            <input
              type="text"
              placeholder={type === 'expense' ? 'Наприклад, обід з друзями' : 'Наприклад, зарплата'}
              value={note}
              maxLength={80}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
        </div>

        <div className="modal-actions">
          {!isNew && (
            <button type="button" className="btn btn-danger" onClick={() => onDelete(tx)}>
              Видалити
            </button>
          )}
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Скасувати
          </button>
          <button type="submit" className="btn btn-primary">
            {isNew ? 'Додати' : 'Зберегти'}
          </button>
        </div>
      </form>
    </div>
  );
}
