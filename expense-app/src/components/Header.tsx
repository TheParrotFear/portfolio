import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Moon, MoreHorizontal, Plus, Sun, Trash2 } from 'lucide-react';
import type { Theme } from '../types';
import { currentMonthKey, monthLabel, shiftMonth } from '../utils';

interface Props {
  month: string;
  onMonth: (m: string) => void;
  theme: Theme;
  onTheme: () => void;
  onAdd: () => void;
  onExport: () => void;
  onClear: () => void;
  canExport: boolean;
}

export default function Header(p: Props) {
  const isCurrent = p.month === currentMonthKey();
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menu]);

  return (
    <header className="header">
      <div className="brand">
        <span className="brand-mark" aria-hidden>
          ₴
        </span>
        <span className="brand-name">Гаманець</span>
      </div>

      <div className="month-switch" role="group" aria-label="Вибір місяця">
        <button className="icon-btn" onClick={() => p.onMonth(shiftMonth(p.month, -1))} aria-label="Попередній місяць">
          <ChevronLeft size={20} />
        </button>
        <div className="month-label">
          <span>{monthLabel(p.month)}</span>
          {!isCurrent && (
            <button className="link-btn" onClick={() => p.onMonth(currentMonthKey())}>
              до поточного
            </button>
          )}
        </div>
        <button className="icon-btn" onClick={() => p.onMonth(shiftMonth(p.month, 1))} aria-label="Наступний місяць">
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="header-actions">
        <button
          className="icon-btn"
          onClick={p.onTheme}
          aria-label={p.theme === 'dark' ? 'Світла тема' : 'Темна тема'}
          title={p.theme === 'dark' ? 'Світла тема' : 'Темна тема'}
        >
          {p.theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
        </button>

        <div className="menu-wrap" ref={menuRef}>
          <button className="icon-btn" onClick={() => setMenu((v) => !v)} aria-label="Ще дії" aria-expanded={menu}>
            <MoreHorizontal size={20} />
          </button>
          {menu && (
            <div className="menu" role="menu">
              <button
                role="menuitem"
                disabled={!p.canExport}
                onClick={() => {
                  p.onExport();
                  setMenu(false);
                }}
              >
                <Download size={16} /> Експорт у CSV
              </button>
              <button
                role="menuitem"
                className="danger"
                disabled={!p.canExport}
                onClick={() => {
                  setMenu(false);
                  p.onClear();
                }}
              >
                <Trash2 size={16} /> Видалити всі дані
              </button>
            </div>
          )}
        </div>

        <button className="btn btn-primary add-desktop" onClick={p.onAdd}>
          <Plus size={18} strokeWidth={2.5} /> Додати
        </button>
      </div>
    </header>
  );
}
