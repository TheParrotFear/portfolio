// Веб-версія сховища: localStorage (той самий API, що й kv.ts)
export const kv = {
  getItemSync: (key: string): string | null => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: async (key: string, value: string): Promise<void> => {
    localStorage.setItem(key, value);
  },
};
