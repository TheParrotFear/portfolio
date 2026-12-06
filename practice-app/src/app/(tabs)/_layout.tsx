import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, Tabs } from 'expo-router';
import { Platform } from 'react-native';
import { useStore } from '@/lib/store';
import { colors } from '@/lib/theme';

// Веб-демо на Netlify: хостинг ставить свій значок у правий нижній кут (≈64 px заввишки).
// Залишаємо під вкладками місце, щоб він не закривав «Статистику».
const WEB_BADGE_SPACE = Platform.OS === 'web' ? 64 : 0;

export default function TabLayout() {
  const { onboarded } = useStore();
  // Перший запуск: спочатку пояснюємо, що це за застосунок
  if (!onboarded) return <Redirect href="/welcome" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.line,
          ...(WEB_BADGE_SPACE ? { height: 56 + WEB_BADGE_SPACE, paddingBottom: WEB_BADGE_SPACE } : null),
        },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Заняття', tabBarIcon: ({ color, size }) => <Ionicons name="timer-outline" size={size} color={color as string} /> }}
      />
      <Tabs.Screen
        name="metronome"
        options={{ title: 'Метроном', tabBarIcon: ({ color, size }) => <Ionicons name="pulse" size={size} color={color as string} /> }}
      />
      <Tabs.Screen
        name="stats"
        options={{ title: 'Статистика', tabBarIcon: ({ color, size }) => <Ionicons name="stats-chart" size={size} color={color as string} /> }}
      />
    </Tabs>
  );
}
