import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Screen } from '@/components/ui';
import { useMetronome } from '@/lib/useMetronome';
import { colors, radius } from '@/lib/theme';
import { kv as Storage } from '@/lib/kv';

const MIN = 30;
const MAX = 260;
const SIGNATURES = [
  { label: '2/4', beats: 2 },
  { label: '3/4', beats: 3 },
  { label: '4/4', beats: 4 },
  { label: '5/4', beats: 5 },
  { label: '6/8', beats: 6 },
  { label: '7/8', beats: 7 },
];
const KEY = 'practice:metronome';

function tempoName(bpm: number) {
  if (bpm < 60) return 'Largo';
  if (bpm < 76) return 'Adagio';
  if (bpm < 108) return 'Andante';
  if (bpm < 120) return 'Moderato';
  if (bpm < 168) return 'Allegro';
  return 'Presto';
}

function loadSaved(): { bpm: number; beats: number; accent: boolean } {
  try {
    const raw = Storage.getItemSync(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { bpm: 90, beats: 4, accent: true };
}

export default function MetronomeScreen() {
  const [saved] = useState(loadSaved);
  const [bpm, setBpm] = useState(saved.bpm);
  const [beats, setBeats] = useState(saved.beats);
  const [accent, setAccent] = useState(saved.accent);
  const taps = useRef<number[]>([]);

  const m = useMetronome(bpm, beats, accent);

  useEffect(() => {
    Storage.setItem(KEY, JSON.stringify({ bpm, beats, accent })).catch(() => {});
  }, [bpm, beats, accent]);

  useEffect(() => {
    if (!m.running) return;
    activateKeepAwakeAsync('metronome').catch(() => {});
    return () => {
      deactivateKeepAwake('metronome').catch(() => {});
    };
  }, [m.running]);

  function change(delta: number) {
    setBpm((b) => Math.min(MAX, Math.max(MIN, b + delta)));
    Haptics.selectionAsync().catch(() => {});
  }

  /** Tap tempo: середній інтервал між останніми натисканнями */
  function tapTempo() {
    const now = Date.now();
    const list = taps.current.filter((t) => now - t < 2500);
    list.push(now);
    taps.current = list.slice(-6);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (taps.current.length >= 2) {
      const gaps = taps.current.slice(1).map((t, i) => t - taps.current[i]);
      const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
      setBpm(Math.min(MAX, Math.max(MIN, Math.round(60000 / avg))));
    }
  }

  return (
    <Screen title="Метроном" subtitle="Рівний клік для відпрацювання темпу. Продовжує грати, навіть якщо перейдеш на іншу вкладку.">
      <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 28 }}>
        {/* Удари такту */}
        <View style={st.dots}>
          {Array.from({ length: beats }, (_, i) => {
            const on = m.beat === i;
            const first = i === 0 && accent;
            return (
              <View
                key={i}
                style={[
                  st.dot,
                  first && st.dotFirst,
                  on && { backgroundColor: first ? colors.accent : colors.text, transform: [{ scale: 1.25 }] },
                ]}
              />
            );
          })}
        </View>

        <Text style={st.bpm}>{bpm}</Text>
        <Text style={st.bpmLabel}>BPM · {tempoName(bpm)}</Text>

        <View style={st.row}>
          {[-5, -1, +1, +5].map((d) => (
            <Pressable key={d} onPress={() => change(d)} style={({ pressed }) => [st.step, pressed && { opacity: 0.6 }]}>
              <Text style={st.stepText}>{d > 0 ? `+${d}` : d}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <Button label={m.running ? 'Стоп' : 'Старт'} icon={m.running ? 'stop' : 'play'} onPress={m.toggle} />
      <Button label="Tap tempo — натискай у ритм" icon="hand-left-outline" kind="ghost" onPress={tapTempo} />

      <Card style={{ gap: 14 }}>
        <Text style={st.label}>Розмір</Text>
        <View style={st.sigs}>
          {SIGNATURES.map((sg) => (
            <Pressable
              key={sg.label}
              onPress={() => setBeats(sg.beats)}
              style={[st.sig, beats === sg.beats && st.sigOn]}
            >
              <Text style={[st.sigText, beats === sg.beats && { color: '#1a1206' }]}>{sg.label}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={() => setAccent((a) => !a)} style={st.toggleRow}>
          <Text style={st.toggleText}>Акцент на першу долю</Text>
          <View style={[st.switch, accent && st.switchOn]}>
            <View style={[st.knob, accent && { alignSelf: 'flex-end' }]} />
          </View>
        </Pressable>
      </Card>
    </Screen>
  );
}

const st = StyleSheet.create({
  dots: { flexDirection: 'row', gap: 12, marginBottom: 14, flexWrap: 'wrap', justifyContent: 'center' },
  dot: { width: 18, height: 18, borderRadius: 9, backgroundColor: colors.card2, borderWidth: 1, borderColor: colors.line },
  dotFirst: { borderColor: colors.accent },
  bpm: { color: colors.text, fontSize: 96, fontWeight: '200', fontVariant: ['tabular-nums'], letterSpacing: -3, lineHeight: 104 },
  bpmLabel: { color: colors.accent, fontSize: 15, fontWeight: '700', letterSpacing: 1 },
  row: { flexDirection: 'row', gap: 10, marginTop: 18 },
  step: { width: 64, paddingVertical: 12, borderRadius: radius.md, backgroundColor: colors.card2, alignItems: 'center', borderWidth: 1, borderColor: colors.line },
  stepText: { color: colors.text, fontSize: 17, fontWeight: '700' },
  label: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  sigs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sig: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.sm, backgroundColor: colors.card2, borderWidth: 1, borderColor: colors.line },
  sigOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  sigText: { color: colors.text, fontWeight: '700', fontSize: 15 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toggleText: { color: colors.text, fontSize: 16 },
  switch: { width: 50, height: 30, borderRadius: 15, backgroundColor: colors.card2, padding: 3, borderWidth: 1, borderColor: colors.line },
  switchOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff' },
});
