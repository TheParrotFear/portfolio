// Браузер: доріжка як Blob-посилання (файлової системи тут немає).
import { buildMetronomeWav } from './metronomeWav';

const cache = new Map<string, string>();

export async function metronomeTrackUri(bpm: number, beatsPerBar: number, accentFirst: boolean): Promise<string> {
  const key = `${bpm}-${beatsPerBar}-${accentFirst ? 1 : 0}`;
  let uri = cache.get(key);
  if (!uri) {
    const bytes = buildMetronomeWav(bpm, beatsPerBar, accentFirst);
    uri = URL.createObjectURL(new Blob([bytes.buffer as ArrayBuffer], { type: 'audio/wav' }));
    cache.set(key, uri);
  }
  return uri;
}
