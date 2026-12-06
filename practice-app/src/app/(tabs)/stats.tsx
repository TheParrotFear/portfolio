import { Alert, Platform, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Screen, SectionTitle, SessionRow } from '@/components/ui';
import { dayKey, formatDayTitle, formatMinutes, weekdayShort } from '@/lib/dates';
import { lastNDays, minutesByCategory, streak } from '@/lib/stats';
import { Session, useStore } from '@/lib/store';
import { categoryById, colors } from '@/lib/theme';

export default function StatsScreen() {
  const { sessions, goalMinutes, deleteSession, addDemoData, clearHistory } = useStore();

  const week = lastNDays(sessions, 7);
  const weekTotal = week.reduce((a, d) => a + d.minutes, 0);
  const maxDay = Math.max(goalMinutes, ...week.map((d) => d.minutes));
  const goalDays = week.filter((d) => d.minutes >= goalMinutes).length;

  const weekKeys = new Set(week.map((d) => d.key));
  const byCat = minutesByCategory(sessions.filter((s) => weekKeys.has(dayKey(s.startedAt))));

  // Історія, згрупована по днях
  const groups = new Map<string, Session[]>();
  for (const s of sessions) {
    const k = dayKey(s.startedAt);
    groups.set(k, [...(groups.get(k) ?? []), s]);
  }

  function confirmDelete(title: string, text: string, go: () => void) {
    if (Platform.OS === 'web') {
      if (window.confirm(title)) go();
    } else {
      Alert.alert(title, text, [
        { text: 'Скасувати', style: 'cancel' },
        { text: 'Видалити', style: 'destructive', onPress: go },
      ]);
    }
  }

  const askDelete = (s: Session) => confirmDelete('Видалити заняття?', 'Його не можна буде відновити.', () => deleteSession(s.id));
  const askClear = () =>
    confirmDelete('Очистити всю історію?', 'Усі заняття і статистика зникнуть. Ціль на день залишиться.', clearHistory);

  if (sessions.length === 0) {
    return (
      <Screen title="Статистика">
        <Card style={{ alignItems: 'center', gap: 12, paddingVertical: 36 }}>
          <Text style={{ fontSize: 44 }}>📊</Text>
          <Text style={st.emptyTitle}>Тут з’явиться твій прогрес</Text>
          <Text style={st.emptyText}>Заверши перше заняття або подивись, як це виглядає, на демо-даних.</Text>
        </Card>
        <Button label="Додати демо-дані" icon="sparkles" kind="ghost" onPress={addDemoData} />
      </Screen>
    );
  }

  return (
    <Screen title="Статистика" subtitle="Скільки ти граєш і на що йде час. Добре видно, що ти відкладаєш.">
      <View style={st.tiles}>
        <Card style={st.tile}>
          <Text style={st.tileValue}>🔥 {streak(sessions)}</Text>
          <Text style={st.tileLabel}>днів поспіль</Text>
        </Card>
        <Card style={st.tile}>
          <Text style={st.tileValue}>{formatMinutes(weekTotal)}</Text>
          <Text style={st.tileLabel}>за 7 днів</Text>
        </Card>
        <Card style={st.tile}>
          <Text style={st.tileValue}>{goalDays}/7</Text>
          <Text style={st.tileLabel}>днів з ціллю</Text>
        </Card>
      </View>

      <Card>
        <Text style={st.cardTitle}>Останні 7 днів</Text>
        <View style={st.chart}>
          {/* Лінія цілі */}
          <View style={[st.goalLine, { bottom: (goalMinutes / maxDay) * 140 + 22 }]} />
          {week.map((d) => {
            const h = d.minutes > 0 ? Math.max(6, (d.minutes / maxDay) * 140) : 3;
            const reached = d.minutes >= goalMinutes;
            return (
              <View key={d.key} style={st.col}>
                <Text style={st.colValue}>{d.minutes ? Math.round(d.minutes) : ''}</Text>
                <View style={[st.colBar, { height: h, backgroundColor: reached ? colors.accent : d.minutes ? '#7a6340' : colors.card2 }]} />
                <Text style={[st.colDay, d.key === dayKey(new Date()) && { color: colors.text }]}>{weekdayShort(d.date)}</Text>
              </View>
            );
          })}
        </View>
        <Text style={st.legend}>Пунктир — ціль {goalMinutes} хв на день</Text>
      </Card>

      {byCat.length > 0 && (
        <Card style={{ gap: 12 }}>
          <Text style={st.cardTitle}>На що пішов час за тиждень</Text>
          {byCat.map(([id, min]) => {
            const c = categoryById(id);
            return (
              <View key={id} style={{ gap: 6 }}>
                <View style={st.catTop}>
                  <Text style={st.catName}>{c.label}</Text>
                  <Text style={st.catMin}>{formatMinutes(min)}</Text>
                </View>
                <View style={st.catTrack}>
                  <View style={[st.catFill, { width: `${(min / byCat[0][1]) * 100}%`, backgroundColor: c.color }]} />
                </View>
              </View>
            );
          })}
        </Card>
      )}

      <SectionTitle>Історія · утримуй, щоб видалити</SectionTitle>
      {[...groups.entries()].slice(0, 14).map(([k, list]) => (
        <Card key={k} style={{ paddingVertical: 8 }}>
          <View style={st.dayHead}>
            <Text style={st.dayTitle}>{formatDayTitle(k)}</Text>
            <Text style={st.dayTotal}>{formatMinutes(list.reduce((a, s) => a + s.seconds / 60, 0))}</Text>
          </View>
          {list.map((s) => (
            <SessionRow key={s.id} session={s} onLongPress={() => askDelete(s)} />
          ))}
        </Card>
      ))}

      <Button label="Очистити історію" icon="trash-outline" kind="danger" onPress={askClear} style={{ marginTop: 8 }} />
    </Screen>
  );
}

const st = StyleSheet.create({
  tiles: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, padding: 14, alignItems: 'center' },
  tileValue: { color: colors.text, fontSize: 19, fontWeight: '800' },
  tileLabel: { color: colors.muted, fontSize: 12, marginTop: 4, textAlign: 'center' },
  cardTitle: { color: colors.text, fontSize: 17, fontWeight: '700', marginBottom: 4 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', height: 190, gap: 8, marginTop: 8 },
  goalLine: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed', borderColor: colors.accent, opacity: 0.6 },
  col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  colValue: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  colBar: { width: '100%', maxWidth: 34, borderRadius: 8 },
  colDay: { color: colors.muted, fontSize: 12, fontWeight: '600', height: 18 },
  legend: { color: colors.muted, fontSize: 12, marginTop: 10 },
  catTop: { flexDirection: 'row', justifyContent: 'space-between' },
  catName: { color: colors.text, fontSize: 15, fontWeight: '600' },
  catMin: { color: colors.muted, fontSize: 14 },
  catTrack: { height: 8, borderRadius: 999, backgroundColor: colors.card2, overflow: 'hidden' },
  catFill: { height: '100%', borderRadius: 999 },
  dayHead: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8, paddingBottom: 2 },
  dayTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  dayTotal: { color: colors.accent, fontSize: 15, fontWeight: '700' },
  emptyTitle: { color: colors.text, fontSize: 20, fontWeight: '700' },
  emptyText: { color: colors.muted, fontSize: 15, textAlign: 'center' },
});
