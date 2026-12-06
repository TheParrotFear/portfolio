export const colors = {
  bg: '#0e0e11',
  card: '#18181d',
  card2: '#212128',
  line: '#2b2b33',
  text: '#f2f2f5',
  muted: '#8e8e99',
  accent: '#ffb547',
  accentDim: 'rgba(255,181,71,0.15)',
  green: '#4ade80',
  red: '#f87171',
};

export const radius = { sm: 10, md: 16, lg: 24 };

/** Категорії занять: назва, іконка (Ionicons) і колір. */
export const CATEGORIES = [
  { id: 'technique', label: 'Техніка', icon: 'fitness', color: '#ffb547' },
  { id: 'repertoire', label: 'Репертуар', icon: 'musical-notes', color: '#60a5fa' },
  { id: 'improv', label: 'Імпровізація', icon: 'flash', color: '#c084fc' },
  { id: 'theory', label: 'Теорія', icon: 'book', color: '#4ade80' },
  { id: 'production', label: 'Продакшн', icon: 'headset', color: '#f472b6' },
  { id: 'other', label: 'Інше', icon: 'ellipsis-horizontal', color: '#94a3b8' },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]['id'];

export function categoryById(id: string) {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
}
