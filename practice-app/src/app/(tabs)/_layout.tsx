import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, Tabs } from 'expo-router';
import { useStore } from '@/lib/store';
import { colors } from '@/lib/theme';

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
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.line },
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
