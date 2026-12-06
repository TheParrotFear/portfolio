import Ionicons from '@expo/vector-icons/Ionicons';
import { ReactNode } from 'react';
import { Pressable, ScrollView, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { categoryById, colors, radius } from '@/lib/theme';
import { formatMinutes, formatTime } from '@/lib/dates';
import type { Session } from '@/lib/store';

export function Screen({ title, subtitle, right, children }: { title: string; subtitle?: string; right?: ReactNode; children: ReactNode }) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.header}>
          <Text style={s.title}>{title}</Text>
          {right}
        </View>
        {subtitle && <Text style={s.subtitle}>{subtitle}</Text>}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

type BtnProps = { label: string; onPress: () => void; kind?: 'main' | 'ghost' | 'danger'; icon?: keyof typeof Ionicons.glyphMap; style?: StyleProp<ViewStyle> };
export function Button({ label, onPress, kind = 'main', icon, style }: BtnProps) {
  const main = kind === 'main';
  const fg = main ? '#1a1206' : kind === 'danger' ? colors.red : colors.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [s.btn, main ? s.btnMain : s.btnGhost, pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] }, style]}
    >
      {icon && <Ionicons name={icon} size={20} color={fg} />}
      <Text style={[s.btnText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function SessionRow({ session, onLongPress }: { session: Session; onLongPress?: () => void }) {
  const c = categoryById(session.category);
  return (
    <Pressable onLongPress={onLongPress} style={s.row}>
      <View style={[s.rowIcon, { backgroundColor: c.color + '22' }]}>
        <Ionicons name={c.icon as keyof typeof Ionicons.glyphMap} size={18} color={c.color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.rowTitle}>{c.label}</Text>
        <Text style={s.rowSub} numberOfLines={1}>
          {formatTime(session.startedAt)}
          {session.note ? ` · ${session.note}` : ''}
        </Text>
      </View>
      <Text style={s.rowMin}>{formatMinutes(session.seconds / 60)}</Text>
    </Pressable>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <Text style={s.section}>{children}</Text>;
}

export const s = StyleSheet.create({
  scroll: { padding: 20, paddingBottom: 40, gap: 16, maxWidth: 640, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  title: { color: colors.text, fontSize: 32, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: colors.muted, fontSize: 15, lineHeight: 21, marginTop: -8 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 20, borderWidth: 1, borderColor: colors.line },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 16, paddingHorizontal: 20, borderRadius: radius.md },
  btnMain: { backgroundColor: colors.accent },
  btnGhost: { backgroundColor: colors.card2, borderWidth: 1, borderColor: colors.line },
  btnText: { fontSize: 17, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  rowIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { color: colors.text, fontSize: 16, fontWeight: '600' },
  rowSub: { color: colors.muted, fontSize: 13, marginTop: 1 },
  rowMin: { color: colors.text, fontSize: 15, fontWeight: '700' },
  section: { color: colors.muted, fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginTop: 8 },
});
