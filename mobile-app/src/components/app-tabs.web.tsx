import { Tabs, TabList, TabTrigger, TabSlot, type TabTriggerSlotProps } from 'expo-router/ui';
import { Pressable, Text, View } from 'react-native';
import { useColors } from '@/constants/theme';

const TABS = [
  { name: 'index', href: '/', label: '本周活动', icon: '📅' },
  { name: 'food', href: '/food', label: '屯里食堂', icon: '🍜' },
  { name: 'talk', href: '/talk', label: '屯里二三事', icon: '📰' },
] as const;

export default function AppTabs() {
  const c = useColors();
  return (
    <Tabs style={{ flex: 1, backgroundColor: c.background }}>
      <TabSlot style={{ flex: 1 }} />
      <TabList asChild>
        <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: c.border, backgroundColor: c.card, paddingVertical: 6 }}>
          {TABS.map(t => (
            <TabTrigger key={t.name} name={t.name} href={t.href} asChild>
              <TabButton icon={t.icon}>{t.label}</TabButton>
            </TabTrigger>
          ))}
        </View>
      </TabList>
    </Tabs>
  );
}

function TabButton({ children, isFocused, icon, onPress }: TabTriggerSlotProps & { icon: string }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="tab" onPress={onPress} style={{ flex: 1, alignItems: 'center', gap: 2, paddingVertical: 4 }}>
      <Text style={{ fontSize: 20, opacity: isFocused ? 1 : 0.55 }}>{icon}</Text>
      <Text style={{ fontSize: 12, fontWeight: isFocused ? '700' : '500', color: isFocused ? c.tint : c.secondary }}>{children}</Text>
    </Pressable>
  );
}
