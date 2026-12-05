import { useCallback, useEffect, useState } from 'react';
import type { Theme, Tx } from './types';

const TX_KEY = 'expense-tracker:transactions';
const THEME_KEY = 'expense-tracker:theme';

function load(): Tx[] {
  try {
    const raw = localStorage.getItem(TX_KEY);
    const data = raw ? JSON.parse(raw) : [];
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

/** Усі записи + дії над ними. Дані автоматично зберігаються в localStorage. */
export function useTransactions() {
  const [txs, setTxs] = useState<Tx[]>(load);

  useEffect(() => {
    localStorage.setItem(TX_KEY, JSON.stringify(txs));
  }, [txs]);

  const save = useCallback((tx: Tx) => {
    setTxs((list) => {
      const exists = list.some((t) => t.id === tx.id);
      return exists ? list.map((t) => (t.id === tx.id ? tx : t)) : [...list, tx];
    });
  }, []);

  const remove = useCallback((id: string) => {
    setTxs((list) => list.filter((t) => t.id !== id));
  }, []);

  return { txs, setTxs, save, remove };
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(
    () => (document.documentElement.dataset.theme as Theme) || 'dark',
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#101214' : '#f3f0e8');
  }, [theme]);

  const toggle = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);
  return { theme, toggle };
}
