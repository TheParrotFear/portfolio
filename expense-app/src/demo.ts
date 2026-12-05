import type { Tx } from './types';
import { currentMonthKey, daysInMonth, newId, shiftMonth, todayISO } from './utils';

type Template = [category: string, note: string, min: number, max: number];

const EXPENSES: Template[] = [
  ['food', 'АТБ, продукти на тиждень', 350, 900],
  ['food', 'Кава з друзями', 70, 160],
  ['food', 'Обід у їдальні', 110, 220],
  ['food', 'Сільпо', 250, 700],
  ['food', 'Піца на вечір', 280, 420],
  ['transport', 'Метро, поповнення картки', 100, 200],
  ['transport', 'Uklon додому', 120, 260],
  ['transport', 'Квиток на електричку', 60, 140],
  ['fun', 'Кіно', 180, 260],
  ['fun', 'Steam, гра на розпродажі', 150, 450],
  ['fun', 'Концерт', 400, 800],
  ['study', 'Курс англійської', 600, 900],
  ['study', 'Книга з програмування', 300, 550],
  ['other', 'Подарунок другу', 300, 600],
  ['other', 'Аптека', 90, 300],
];

const rand = (min: number, max: number) => Math.round((min + Math.random() * (max - min)) / 5) * 5;
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

/** Генерує реалістичні записи за поточний і два попередні місяці */
export function makeDemoData(): Tx[] {
  const today = todayISO();
  const result: Tx[] = [];

  for (let back = 2; back >= 0; back--) {
    const month = shiftMonth(currentMonthKey(), -back);
    const lastDay = back === 0 ? Number(today.slice(8, 10)) : daysInMonth(month);
    const day = (d: number) => `${month}-${String(Math.min(d, lastDay)).padStart(2, '0')}`;
    const add = (type: Tx['type'], category: string, note: string, amount: number, date: string) =>
      result.push({ id: newId() + result.length, type, category, note, amount, date });

    // Доходи
    add('income', 'salary', 'Стипендія + підробіток', rand(9000, 11000), day(1));
    if (Math.random() > 0.3) add('income', 'freelance', 'Лендинг для клієнта', rand(2500, 6000), day(15));

    // Регулярні витрати
    add('expense', 'utilities', 'Комуналка за квартиру', rand(900, 1500), day(10));
    add('expense', 'utilities', 'Інтернет і мобільний', 250, day(5));

    // Випадкові щоденні витрати
    const count = Math.max(4, Math.round(lastDay * 0.9));
    for (let i = 0; i < count; i++) {
      const [category, note, min, max] = pick(EXPENSES);
      const d = 1 + Math.floor(Math.random() * lastDay);
      add('expense', category, note, rand(min, max), day(d));
    }
  }
  return result;
}
