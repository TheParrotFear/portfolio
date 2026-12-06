import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Card, Screen, SectionTitle, SessionRow } from '@/components/ui';
import { dayKey, formatClock, formatMinutes } from '@/lib/dates';
import { streak } from '@/lib/stats';
import { RunningTimer, useStore } from '@/lib/store';
import { CATEGORIES, CategoryId, colors, radius } from '@/lib/theme';

const GOALS = [15, 30, 45, 60, 90, 120];

function elapsed(t: RunningTimer | null, now: number) {
  if (!t) return 0;
  return t.accumulated + (t.resumedAt ? (now - t.resumedAt) / 1000 : 0);
}

function tap() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}

function confirm(title: string, message: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Скасувати', style: 'cancel' },
    { text: 'Так', style: 'destructive', onPress: onYes },
  ]);
}

export default function PracticeScreen() {
  const { sessions, goalMinutes, setGoalMinutes, timer, setTimer, addSession, deleteSession, addDemoData } = useStore();
  const [category, setCategory] = useState<CategoryId>('technique');
  const [note, setNote] = useState('');
  const [now, setNow] = useState(() => Date.now());

  const running = !!timer?.resumedAt;

  // Оновлюємо циферблат, поки таймер іде
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [running]);

  // Екран не гасне під час заняття
  useEffect(() => {
    if (!running) return;
    activateKeepAwakeAsync('practice').catch(() => {});
    return () => {
      deactivateKeepAwake('practice').catch(() => {});
    };
  }, [running]);

  const seconds = elapsed(timer, now);
  const activeCategory = timer?.category ?? category;

  const today = dayKey(new Date());
  const todaySessions = sessions.filter((s) => dayKey(s.startedAt) === today);
  const todayMin = todaySessions.reduce((a, s) => a + s.seconds / 60, 0) + seconds / 60;
  const progress = Math.min(1, todayMin / goalMinutes);
  const days = streak(sessions);

  function start() {
    tap();
    setNow(Date.now());
    setTimer({ category, accumulated: 0, resumedAt: Date.now(), firstStartedAt: new Date().toISOString() });
  }
  function pause() {
    if (!timer) return;
    tap();
    setTimer({ ...timer, accumulated: elapsed(timer, Date.now()), resumedAt: null });
  }
  function resume() {
    if (!timer) return;
    tap();
    setNow(Date.now());
    setTimer({ ...timer, resumedAt: Date.now() });
  }
  function finish() {
    if (!timer) return;
    const total = Math.round(elapsed(timer, Date.now()));
    if (total < 60) {
      confirm('Менше хвилини', 'Таке коротке заняття не збережеться. Скинути таймер?', () => setTimer(null));
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    addSession({ startedAt: timer.firstStartedAt, seconds: total, category: timer.category, note: note.trim() || undefined });
    setTimer(null);
    setNote('');
  }
  function cycleGoal() {
    const i = GOALS.indexOf(goalMinutes);
    setGoalMinutes(GOALS[(i + 1) % GOALS.length]);
    Haptics.selectionAsync().catch(() => {});
  }

  return (
    <Screen
      title="Репетиція"
      subtitle="Взяв інструмент — запусти таймер. Так видно, скільки ти насправді займаєшся."
      right={
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <View style={st.streak}>
            <Text style={st.streakText}>🔥 {days}</Text>
          </View>
          <Pressable onPress={() => router.push('/welcome')} hitSlop={10} accessibilityLabel="Як це працює">
            <Ionicons name="help-circle-outline" size={28} color={colors.muted} />
          </Pressable>
        </View>
      }
    >
      {/* Ціль на день */}
      <Pressable onPress={cycleGoal}>
        <Card>
          <View style={st.goalTop}>
            <Text style={st.goalLabel}>Сьогодні</Text>
            <Text style={st.goalHint}>ціль {goalMinutes} хв · натисни, щоб змінити</Text>
          </View>
          <Text style={st.goalValue}>
            {formatMinutes(todayMin)}
            {progress >= 1 ? '  ✓' : ''}
          </Text>
          <View style={st.bar}>
            <View style={[st.barFill, { width: `${progress * 100}%`, backgroundColor: progress >= 1 ? colors.green : colors.accent }]} />
          </View>
        </Card>
      </Pressable>

      {/* Таймер */}
      <Card style={{ alignItems: 'center', gap: 18 }}>
        <Text style={[st.clock, running && { color: colors.accent }]}>{formatClock(seconds)}</Text>
        <Text style={st.hint}>{timer ? (running ? 'Йде заняття' : 'Пауза') : 'Над чим працюєш?'}</Text>

        <View style={st.chips}>
          {CATEGORIES.map((c) => {
            const on = activeCategory === c.id;
            return (
              <Pressable
                key={c.id}
                disabled={!!timer}
                onPress={() => setCategory(c.id)}
                style={[st.chip, on && { backgroundColor: c.color + '26', borderColor: c.color }, !!timer && !on && { opacity: 0.35 }]}
              >
                <Ionicons name={c.icon as keyof typeof Ionicons.glyphMap} size={15} color={on ? c.color : colors.muted} />
                <Text style={[st.chipText, on && { color: colors.text }]}>{c.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {timer && (
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Нотатка: що відпрацював?"
            placeholderTextColor={colors.muted}
            style={st.input}
            maxLength={80}
          />
        )}

        <View style={st.actions}>
          {!timer && <Button label="Почати заняття" icon="play" onPress={start} style={{ flex: 1 }} />}
          {timer && running && <Button label="Пауза" icon="pause" kind="ghost" onPress={pause} style={{ flex: 1 }} />}
          {timer && !running && <Button label="Далі" icon="play" kind="ghost" onPress={resume} style={{ flex: 1 }} />}
          {timer && <Button label="Завершити" icon="checkmark" onPress={finish} style={{ flex: 1 }} />}
        </View>
        {timer && (
          <Pressable onPress={() => confirm('Скинути таймер?', 'Час цього заняття не збережеться.', () => setTimer(null))}>
            <Text style={st.reset}>Скинути</Text>
          </Pressable>
        )}
      </Card>

      {/* Заняття за сьогодні */}
      <SectionTitle>Заняття сьогодні</SectionTitle>
      <Card style={{ paddingVertical: 8 }}>
        {todaySessions.length === 0 ? (
          <Text style={st.empty}>Сьогодні ще не займався. Обери, над чим працюєш, і натисни «Почати заняття» 🎸</Text>
        ) : (
          todaySessions.map((s) => (
            <SessionRow
              key={s.id}
              session={s}
              onLongPress={() => confirm('Видалити заняття?', 'Його не можна буде відновити.', () => deleteSession(s.id))}
            />
          ))
        )}
      </Card>

      {sessions.length === 0 && (
        <Button label="Додати демо-дані" icon="sparkles" kind="ghost" onPress={addDemoData} />
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  streak: { backgroundColor: colors.accentDim, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  streakText: { color: colors.accent, fontWeight: '800', fontSize: 16 },
  goalTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  goalLabel: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  goalHint: { color: colors.muted, fontSize: 13 },
  goalValue: { color: colors.text, fontSize: 30, fontWeight: '800', marginVertical: 10 },
  bar: { height: 10, borderRadius: 999, backgroundColor: colors.card2, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 999 },
  clock: { color: colors.text, fontSize: 72, fontWeight: '200', fontVariant: ['tabular-nums'], letterSpacing: -2, marginTop: 8 },
  hint: { color: colors.muted, fontSize: 14, marginTop: -10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card2 },
  chipText: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  input: { alignSelf: 'stretch', backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, color: colors.text, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  actions: { flexDirection: 'row', gap: 10, alignSelf: 'stretch' },
  reset: { color: colors.muted, fontSize: 14, textDecorationLine: 'underline' },
  empty: { color: colors.muted, fontSize: 15, paddingVertical: 14, textAlign: 'center' },
});
