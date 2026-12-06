import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui';
import { useStore } from '@/lib/store';
import { colors, radius } from '@/lib/theme';

const POINTS: { icon: keyof typeof Ionicons.glyphMap; title: string; text: string }[] = [
  {
    icon: 'timer-outline',
    title: 'Засікай заняття',
    text: 'Взяв інструмент — натисни «Почати». Обери, над чим працюєш: техніка, пісні, імпровізація, продакшн.',
  },
  {
    icon: 'flame-outline',
    title: 'Тримай серію',
    text: 'Постав ціль на день, наприклад 30 хвилин. Займаєшся щодня — серія 🔥 росте, і прогрес не стоїть на місці.',
  },
  {
    icon: 'pulse',
    title: 'Метроном під рукою',
    text: 'Рівний клік з акцентом на першу долю. Можна грати з ним, поки йде таймер заняття.',
  },
  {
    icon: 'stats-chart',
    title: 'Бач реальну картину',
    text: 'Скільки ти насправді граєш за тиждень і на що йде час. Часто виявляється, що техніку ти робиш, а пісні — ні.',
  },
];

export default function Welcome() {
  const { setOnboarded, addDemoData, sessions } = useStore();

  function done(withDemo: boolean) {
    if (withDemo && sessions.length === 0) addDemoData();
    setOnboarded();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={st.wrap}>
        <Text style={st.emoji}>🎸</Text>
        <Text style={st.title}>Репетиція</Text>
        <Text style={st.lead}>Щоденник занять для музикантів. Допомагає займатися регулярно і бачити, що прогрес є.</Text>

        <View style={{ gap: 12, marginTop: 8 }}>
          {POINTS.map((p) => (
            <View key={p.title} style={st.point}>
              <View style={st.icon}>
                <Ionicons name={p.icon} size={22} color={colors.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={st.pointTitle}>{p.title}</Text>
                <Text style={st.pointText}>{p.text}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={{ gap: 10, marginTop: 12 }}>
          <Button label="Почати" icon="arrow-forward" onPress={() => done(false)} />
          {sessions.length === 0 && (
            <Button label="Подивитися на прикладі" icon="sparkles" kind="ghost" onPress={() => done(true)} />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  wrap: { padding: 24, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' },
  emoji: { fontSize: 48, marginTop: 12 },
  title: { color: colors.text, fontSize: 36, fontWeight: '800', letterSpacing: -0.5 },
  lead: { color: colors.muted, fontSize: 17, lineHeight: 24 },
  point: { flexDirection: 'row', gap: 14, backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: colors.line },
  icon: { width: 42, height: 42, borderRadius: 14, backgroundColor: colors.accentDim, alignItems: 'center', justifyContent: 'center' },
  pointTitle: { color: colors.text, fontSize: 17, fontWeight: '700', marginBottom: 3 },
  pointText: { color: colors.muted, fontSize: 15, lineHeight: 21 },
});
