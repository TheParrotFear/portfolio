import type { Tx } from './types';
import { getCategory } from './categories';

const MONTHS = [
  'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
  'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень',
];
const MONTHS_GEN = [
  'січня', 'лютого', 'березня', 'квітня', 'травня', 'червня',
  'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня',
];
const MONTHS_LOC = [
  'січні', 'лютому', 'березні', 'квітні', 'травні', 'червні',
  'липні', 'серпні', 'вересні', 'жовтні', 'листопаді', 'грудні',
];
const WEEKDAYS = ['неділя', 'понеділок', 'вівторок', 'середа', 'четвер', "п'ятниця", 'субота'];

const money = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 0 });
const moneyCents = new Intl.NumberFormat('uk-UA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 1234 → «1 234 ₴», 1234.5 → «1 234,50 ₴» */
export function formatMoney(value: number): string {
  const fmt = Number.isInteger(Math.round(value * 100) / 100) ? money : moneyCents;
  return `${fmt.format(value)} ₴`;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Сьогоднішня дата у форматі YYYY-MM-DD (за місцевим часом) */
export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Ключ місяця YYYY-MM */
export function currentMonthKey(): string {
  return todayISO().slice(0, 7);
}

export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

/** «у грудні» — для підписів на кшталт «Витрати у грудні» */
export function monthLocative(key: string): string {
  return MONTHS_LOC[Number(key.slice(5, 7)) - 1];
}

export function daysInMonth(key: string): number {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

/** «5 грудня, п'ятниця» */
export function dayLabel(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const wd = WEEKDAYS[new Date(y, m - 1, d).getDay()];
  if (iso === todayISO()) return `Сьогодні, ${d} ${MONTHS_GEN[m - 1]}`;
  return `${d} ${MONTHS_GEN[m - 1]}, ${wd}`;
}

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function sumBy(txs: Tx[], type: Tx['type']): number {
  return txs.reduce((s, t) => (t.type === type ? s + t.amount : s), 0);
}

/** Експорт усіх записів у CSV (з BOM і «;», щоб Excel одразу правильно відкрив кирилицю) */
export function exportCSV(txs: Tx[]): void {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const rows = [...txs]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((t) =>
      [
        t.date,
        t.type === 'expense' ? 'Витрата' : 'Дохід',
        esc(getCategory(t.category).name),
        (t.type === 'expense' ? -t.amount : t.amount).toFixed(2).replace('.', ','),
        esc(t.note),
      ].join(';'),
    );
  const csv = '﻿' + ['Дата;Тип;Категорія;Сума, ₴;Коментар', ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `vytraty-${todayISO()}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
