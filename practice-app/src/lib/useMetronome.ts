import { useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';

const CLICK = require('../../assets/sounds/click.wav');
const ACCENT = require('../../assets/sounds/accent.wav');

/**
 * Метроном. Кожен наступний удар рахується від моменту старту (а не від попереднього удару),
 * тому затримки таймерів не накопичуються і темп не «пливе».
 */
export function useMetronome(bpm: number, beatsPerBar: number, accentFirst: boolean) {
  const click = useAudioPlayer(CLICK);
  const accent = useAudioPlayer(ACCENT);
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState(-1);

  // Актуальні налаштування для таймера (змінюються на ходу)
  const cfg = useRef({ bpm, beatsPerBar, accentFirst });
  useEffect(() => {
    cfg.current = { bpm, beatsPerBar, accentFirst };
  }, [bpm, beatsPerBar, accentFirst]);

  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  // anchor/count рахують час, beatNo — позицію в такті (не скидається при зміні темпу)
  const sched = useRef({ anchor: 0, count: 0, bpm, beatNo: 0 });
  const tickRef = useRef<() => void>(() => {});

  useEffect(() => {
    tickRef.current = () => {
      const st = sched.current;
      const c = cfg.current;
      // Якщо темп змінили на ходу, перераховуємо сітку від поточного удару
      if (st.bpm !== c.bpm) {
        st.anchor = performance.now();
        st.bpm = c.bpm;
        st.count = 0;
      }
      const index = st.beatNo % c.beatsPerBar;
      const strong = index === 0 && c.accentFirst;
      const p = strong ? accent : click;
      try {
        p.seekTo(0);
        p.play();
      } catch {}
      Haptics.impactAsync(strong ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      setBeat(index);

      st.beatNo++;
      st.count++;
      const next = st.anchor + (st.count * 60000) / st.bpm;
      timeout.current = setTimeout(() => tickRef.current(), Math.max(0, next - performance.now()));
    };
  }, [accent, click]);

  const stop = useCallback(() => {
    if (timeout.current) clearTimeout(timeout.current);
    timeout.current = null;
    setRunning(false);
    setBeat(-1);
  }, []);

  const start = useCallback(() => {
    if (timeout.current) clearTimeout(timeout.current);
    sched.current = { anchor: performance.now(), count: 0, bpm: cfg.current.bpm, beatNo: 0 };
    setRunning(true);
    tickRef.current();
  }, []);

  // Зупиняємо, коли екран закривається
  useEffect(
    () => () => {
      if (timeout.current) clearTimeout(timeout.current);
    },
    [],
  );

  return { running, beat, start, stop, toggle: running ? stop : start };
}
