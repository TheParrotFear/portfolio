import {
  Bus,
  Gamepad2,
  GraduationCap,
  Laptop,
  Lightbulb,
  Shapes,
  UtensilsCrossed,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { TxType } from './types';

export interface Category {
  id: string;
  name: string;
  color: string;
  icon: LucideIcon;
  /** Для яких типів записів доступна категорія */
  types: TxType[];
}

export const CATEGORIES: Category[] = [
  { id: 'food', name: 'Їжа', color: '#ff8a4c', icon: UtensilsCrossed, types: ['expense'] },
  { id: 'transport', name: 'Транспорт', color: '#4f9dff', icon: Bus, types: ['expense'] },
  { id: 'fun', name: 'Розваги', color: '#f45fa6', icon: Gamepad2, types: ['expense'] },
  { id: 'study', name: 'Навчання', color: '#9d7dff', icon: GraduationCap, types: ['expense'] },
  { id: 'utilities', name: 'Комунальні', color: '#21c1a3', icon: Lightbulb, types: ['expense'] },
  { id: 'salary', name: 'Зарплата', color: '#8fd14f', icon: Wallet, types: ['income'] },
  { id: 'freelance', name: 'Фриланс', color: '#e6b937', icon: Laptop, types: ['income'] },
  { id: 'other', name: 'Інше', color: '#9aa1ab', icon: Shapes, types: ['expense', 'income'] },
];

const byId = new Map(CATEGORIES.map((c) => [c.id, c]));

export function getCategory(id: string): Category {
  return byId.get(id) ?? byId.get('other')!;
}

export function categoriesFor(type: TxType): Category[] {
  return CATEGORIES.filter((c) => c.types.includes(type));
}
