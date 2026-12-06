// На iPhone і Android дані зберігаються в SQLite (expo-sqlite/kv-store).
// Для браузера є окремий файл kv.web.ts з localStorage.
import Storage from 'expo-sqlite/kv-store';

export const kv = {
  getItemSync: (key: string): string | null => Storage.getItemSync(key),
  setItem: (key: string, value: string): Promise<void> => Storage.setItem(key, value),
};
