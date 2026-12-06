/**
 * Генерує WAV-доріжку з уже розставленими кліками метронома.
 * Ритм задає сама аудіосистема телефона, тому кліки рівні,
 * на відміну від запуску кожного кліку з JavaScript.
 */
export const SAMPLE_RATE = 22050;
const CLICK_MS = 35;
/** Мінімальна довжина доріжки, щоб місце, де вона зациклюється, траплялося рідко */
const MIN_SECONDS = 40;

export function trackLayout(bpm: number, beatsPerBar: number) {
  const beatSec = 60 / bpm;
  const barSec = beatSec * beatsPerBar;
  const bars = Math.max(1, Math.ceil(MIN_SECONDS / barSec));
  // Кількість семплів на долю округлюємо, щоб усі долі мали однакову довжину
  const beatSamples = Math.round(beatSec * SAMPLE_RATE);
  const totalBeats = bars * beatsPerBar;
  return { beatSamples, totalBeats, beatSec: beatSamples / SAMPLE_RATE };
}

function renderClick(freq: number, amp: number): Float32Array {
  const n = Math.round((CLICK_MS / 1000) * SAMPLE_RATE);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * 140);
    out[i] = amp * env * (Math.sin(2 * Math.PI * freq * t) + 0.35 * Math.sin(2 * Math.PI * freq * 2.01 * t));
  }
  return out;
}

const NORMAL = renderClick(1100, 0.55);
const STRONG = renderClick(1760, 0.8);

export function buildMetronomeWav(bpm: number, beatsPerBar: number, accentFirst: boolean): Uint8Array {
  const { beatSamples, totalBeats } = trackLayout(bpm, beatsPerBar);
  const samples = beatSamples * totalBeats;
  const buf = new ArrayBuffer(44 + samples * 2);
  const view = new DataView(buf);

  // Заголовок WAV: PCM, моно, 16 біт
  const ascii = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  ascii(0, 'RIFF');
  view.setUint32(4, 36 + samples * 2, true);
  ascii(8, 'WAVE');
  ascii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  ascii(36, 'data');
  view.setUint32(40, samples * 2, true);

  // Тиша вже є (нулі). Додаємо кліки на початок кожної долі.
  for (let b = 0; b < totalBeats; b++) {
    const click = accentFirst && b % beatsPerBar === 0 ? STRONG : NORMAL;
    const start = b * beatSamples;
    for (let i = 0; i < click.length && i < beatSamples; i++) {
      const v = Math.max(-1, Math.min(1, click[i]));
      view.setInt16(44 + (start + i) * 2, Math.round(v * 32767), true);
    }
  }
  return new Uint8Array(buf);
}
