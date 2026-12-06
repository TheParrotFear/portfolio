// Телефон: зберігаємо згенеровану доріжку у кеш і віддаємо її шлях плеєру.
import { File, Paths } from 'expo-file-system';
import { buildMetronomeWav } from './metronomeWav';

export async function metronomeTrackUri(bpm: number, beatsPerBar: number, accentFirst: boolean): Promise<string> {
  const file = new File(Paths.cache, `metronome-v1-${bpm}-${beatsPerBar}-${accentFirst ? 1 : 0}.wav`);
  if (!file.exists) {
    await file.write(buildMetronomeWav(bpm, beatsPerBar, accentFirst));
  }
  return file.uri;
}
