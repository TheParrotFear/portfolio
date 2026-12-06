import { AudioPlayer, useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import { metronomeTrackUri } from './metronomeTrack';
import { trackLayout } from './metronomeWav';

/** Вмикає повтор доріжки (окрема функція, бо властивість плеєра змінюється напряму) */
function startLooped(p: AudioPlayer, uri: string) {
  p.replace({ uri });
  p.loop = true;
  p.play();
}

/**
 * Метроном на зацикленій аудіодоріжці.
 * Кліки вже розставлені всередині WAV-файлу, тому ритм рівний: його веде аудіосистема телефона.
 * Підсвічування доль і вібрація рахуються з поточної позиції відтворення.
 */
export function useMetronome(bpm: number, beatsPerBar: number, accentFirst: boolean) {
  const player = useAudioPlayer(null);
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState(-1);

  const runningRef = useRef(false);
  const beatSec = useRef(60 / bpm);
  const beatsRef = useRef(beatsPerBar);
  const lastBeat = useRef(-1);
  const loadId = useRef(0);

  const load = useCallback(
    async (b: number, beats: number, accent: boolean) => {
      const id = ++loadId.current;
      const uri = await metronomeTrackUri(b, beats, accent);
      // Поки файл готувався, могли знову змінити темп або натиснути «Стоп»
      if (id !== loadId.current || !runningRef.current) return;
      beatSec.current = trackLayout(b, beats).beatSec;
      beatsRef.current = beats;
      lastBeat.current = -1;
      startLooped(player, uri);
    },
    [player],
  );

  // Цикл підсвічування: поки метроном іде, кожен кадр читаємо позицію плеєра
  useEffect(() => {
    if (!running) return;
    let id = 0;
    const loop = () => {
      const t = player.currentTime;
      if (player.playing && t >= 0) {
        const index = Math.floor(t / beatSec.current + 0.02) % beatsRef.current;
        if (index !== lastBeat.current) {
          lastBeat.current = index;
          setBeat(index);
          Haptics.impactAsync(index === 0 ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }
      }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [running, player]);

  const start = useCallback(() => {
    runningRef.current = true;
    setRunning(true);
    load(bpm, beatsPerBar, accentFirst);
  }, [load, bpm, beatsPerBar, accentFirst]);

  const stop = useCallback(() => {
    runningRef.current = false;
    loadId.current++;
    try {
      player.pause();
    } catch {}
    setRunning(false);
    setBeat(-1);
  }, [player]);

  // Змінили темп, розмір чи акцент на ходу: перезапускаємо доріжку (з невеликою затримкою, щоб не смикати на кожне натискання)
  useEffect(() => {
    if (!runningRef.current) return;
    const t = setTimeout(() => load(bpm, beatsPerBar, accentFirst), 250);
    return () => clearTimeout(t);
  }, [bpm, beatsPerBar, accentFirst, load]);

  useEffect(
    () => () => {
      runningRef.current = false;
    },
    [],
  );

  return { running, beat, start, stop, toggle: running ? stop : start };
}
