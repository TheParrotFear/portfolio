export type TxType = 'expense' | 'income';

/** Один запис: витрата або дохід */
export interface Tx {
  id: string;
  type: TxType;
  /** Сума в гривнях, завжди додатна */
  amount: number;
  /** id категорії з categories.ts */
  category: string;
  /** Дата у форматі YYYY-MM-DD */
  date: string;
  note: string;
}

export type Theme = 'dark' | 'light';
