import { kv as Storage } from '@/lib/kv';
import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { CategoryId } from './theme';

export type Session = {
  id: string;
  /** Коли заняття почалося (ISO) */
  startedAt: string;
  /** Тривалість у секундах */
  seconds: number;
  category: CategoryId;
  note?: string;
};

/** Таймер, що йде зараз. Зберігається, щоб не загубитися, якщо застосунок закрили. */
export type RunningTimer = {
  category: CategoryId;
  /** Секунди, набрані до останньої паузи */
  accumulated: number;
  /** Коли таймер востаннє запустили (ms), або null на паузі */
  resumedAt: number | null;
  firstStartedAt: string;
};

type State = {
  ready: boolean;
  sessions: Session[];
  goalMinutes: number;
  timer: RunningTimer | null;
  /** Чи бачив користувач вітальний екран */
  onboarded: boolean;
};

type Api = State & {
  addSession: (s: Omit<Session, 'id'>) => void;
  deleteSession: (id: string) => void;
  setGoalMinutes: (m: number) => void;
  setTimer: (t: RunningTimer | null) => void;
  addDemoData: () => void;
  /** Видаляє всі заняття (і демо, і справжні) */
  clearHistory: () => void;
  setOnboarded: () => void;
};

const KEYS = { sessions: 'practice:sessions', goal: 'practice:goal', timer: 'practice:timer', onboarded: 'practice:onboarded' };

const Ctx = createContext<Api | null>(null);

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = Storage.getItemSync(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  // kv-store читає синхронно, тому дані є вже з першого кадру
  const [state, setState] = useState<State>(() => ({
    ready: true,
    sessions: readJson<Session[]>(KEYS.sessions, []),
    goalMinutes: readJson<number>(KEYS.goal, 30),
    timer: readJson<RunningTimer | null>(KEYS.timer, null),
    onboarded: readJson<boolean>(KEYS.onboarded, false),
  }));

  const save = useCallback((key: string, value: unknown) => {
    Storage.setItem(key, JSON.stringify(value)).catch(() => {});
  }, []);

  const api = useMemo<Api>(
    () => ({
      ...state,
      addSession: (s) =>
        setState((prev) => {
          const sessions = [{ ...s, id: uid() }, ...prev.sessions];
          save(KEYS.sessions, sessions);
          return { ...prev, sessions };
        }),
      deleteSession: (id) =>
        setState((prev) => {
          const sessions = prev.sessions.filter((x) => x.id !== id);
          save(KEYS.sessions, sessions);
          return { ...prev, sessions };
        }),
      setGoalMinutes: (goalMinutes) =>
        setState((prev) => {
          save(KEYS.goal, goalMinutes);
          return { ...prev, goalMinutes };
        }),
      setTimer: (timer) =>
        setState((prev) => {
          save(KEYS.timer, timer);
          return { ...prev, timer };
        }),
      setOnboarded: () =>
        setState((prev) => {
          save(KEYS.onboarded, true);
          return { ...prev, onboarded: true };
        }),
      clearHistory: () =>
        setState((prev) => {
          save(KEYS.sessions, []);
          return { ...prev, sessions: [] };
        }),
      addDemoData: () =>
        setState((prev) => {
          const sessions = [...makeDemo(), ...prev.sessions].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
          save(KEYS.sessions, sessions);
          return { ...prev, sessions };
        }),
    }),
    [state, save],
  );

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore поза StoreProvider');
  return v;
}

/** Демо-дані за останні 12 днів, щоб одразу було видно статистику. */
function makeDemo(): Session[] {
  const plan: [number, CategoryId, number, string?][] = [
    [0, 'technique', 25, 'Гами, 90 bpm'],
    [1, 'repertoire', 40, 'Нова пісня, приспів'],
    [1, 'technique', 15],
    [2, 'improv', 30, 'Блюз у ля'],
    [3, 'production', 55, 'Зведення демо'],
    [4, 'theory', 20, 'Інтервали на слух'],
    [4, 'technique', 20],
    [5, 'repertoire', 35],
    [7, 'technique', 30, 'Арпеджіо 100 bpm'],
    [8, 'improv', 25],
    [9, 'repertoire', 45],
    [11, 'production', 60, 'Аранжування'],
  ];
  return plan.map(([daysAgo, category, minutes, note], i) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    d.setHours(daysAgo === 0 ? Math.max(8, d.getHours() - 2) : 18 - (i % 3) * 2, (i * 13) % 60, 0, 0);
    return { id: uid() + i, startedAt: d.toISOString(), seconds: minutes * 60, category, note };
  });
}
